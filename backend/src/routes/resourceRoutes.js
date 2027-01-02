import express from 'express';
import { body } from 'express-validator';
import Project from '../models/Project.js';
import TaskFolder from '../models/TaskFolder.js';
import Client from '../models/Client.js';
import { Candidate, Employee, Freelancer, Vendor } from '../models/People.js';
import { Allocation, Task } from '../models/Work.js';
import { Invoice, Payment } from '../models/Finance.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { authorize, authorizeResource, protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createCrudController } from '../controllers/crudController.js';
import { createAllocation, sendAllocationEmail } from '../controllers/allocationController.js';
import { notifyProjectCreated } from '../services/projectNotificationService.js';
import { inviteCandidate, inviteEmployee, inviteFreelancer, inviteVendor } from '../services/employeeInviteService.js';
import { applicationRules, getMyProjectApplication, listProjectApplications, submitProjectApplication } from '../controllers/projectApplicationController.js';
import { deleteR2Object } from '../config/r2.js';
import { upload } from '../middleware/upload.js';
import { ensureUniquePersonContact } from '../services/personContactService.js';

const adminRoles = ['super_admin', 'admin'];
const employeeManagers = [...adminRoles, 'employee'];
const hiddenContact = '******';

function hideAdminOnlyFields(fields) {
  return (item, req) => {
    if (adminRoles.includes(req.user.role)) return item;
    const data = typeof item.toObject === 'function' ? item.toObject() : { ...item };
    fields.forEach((field) => { delete data[field]; });
    return data;
  };
}

function employeeOwnedScope(user) {
  return user.linkedEmployee ? { ownerEmployee: user.linkedEmployee } : { _id: null };
}

function maskOtherEmployeeContacts(fields) {
  return (item, req) => {
    if (req.user.role !== 'employee') return item;

    const data = typeof item.toObject === 'function' ? item.toObject() : { ...item };
    const ownerId = data.ownerEmployee?._id || data.ownerEmployee;
    const isOwner = Boolean(req.user.linkedEmployee) && String(ownerId || '') === String(req.user.linkedEmployee);
    data._canManage = isOwner;

    if (!isOwner) fields.forEach((field) => { data[field] = hiddenContact; });
    return data;
  };
}

function vendorScope(user, fallback = {}) {
  if (user.role !== 'vendor') return fallback;
  return user.linkedVendor ? { vendor: user.linkedVendor } : { _id: null };
}

function vendorOwnedData(req, body) {
  if (req.user.role !== 'vendor') return body;
  if (!req.user.linkedVendor) {
    const error = new Error('Vendor account is not linked to a vendor profile');
    error.statusCode = 403;
    throw error;
  }
  const { ownerEmployee, ...data } = body;
  return { ...data, vendor: req.user.linkedVendor };
}

function employeeOwnedData(req, body) {
  if (req.user.role !== 'employee') return body;
  if (!req.user.linkedEmployee) {
    const error = new Error('Employee account is not linked to an employee profile');
    error.statusCode = 403;
    throw error;
  }
  const { vendor, ...data } = body;
  return { ...data, ownerEmployee: req.user.linkedEmployee };
}

function peopleOwnedData(req, body) {
  return employeeOwnedData(req, vendorOwnedData(req, body));
}

async function peopleDataWithUniqueContact(req, body, type, ownership) {
  const data = ownership(req, body);
  if (data.email) data.email = data.email.trim().toLowerCase();
  await ensureUniquePersonContact({ type, data, id: req.params.id });
  return data;
}

function projectData(body) {
  const data = { ...body };
  if (typeof data.applicationQuestions === 'string') {
    data.applicationQuestions = data.applicationQuestions.split('\n').map((question) => question.trim()).filter(Boolean);
  }
  return data;
}

async function removeReplacedProjectFiles(project, user, previous) {
  const currentKeys = new Set((project.files || []).map((file) => file.key).filter(Boolean));
  const removedFiles = (previous?.files || []).filter((file) => file.key && !currentKeys.has(file.key));
  await Promise.all(removedFiles.map((file) => deleteR2Object(file.key)));
}

async function taskFolderData(req, body) {
  const project = await Project.findById(body.project).select('name');
  if (!project) {
    const error = new Error('Selected project was not found');
    error.statusCode = 404;
    throw error;
  }
  return { project: project._id, name: project.name };
}

function passwordSetupStatus(account) {
  if (!account) return 'Not set';
  if (account.passwordSetAt) return 'Password set';
  if (account.passwordSetupToken && account.passwordSetupExpires > new Date()) return 'Setup pending';
  return 'Not set';
}

function enrichPeopleWithPasswordStatus(linkField) {
  return async (items) => {
    if (!items.length) return items;
    const profileIds = items.map((item) => item._id);
    const emails = items.map((item) => item.email?.trim().toLowerCase()).filter(Boolean);
    const users = await User.find({ $or: [{ [linkField]: { $in: profileIds } }, ...(emails.length ? [{ email: { $in: emails } }] : [])] })
      .select(`email ${linkField} passwordSetAt +passwordSetupToken +passwordSetupExpires`)
      .lean();
    const usersByProfile = new Map(users.filter((user) => user[linkField]).map((user) => [String(user[linkField]), user]));
    const usersByEmail = new Map(users.map((user) => [user.email, user]));
    return items.map((item) => {
      const data = typeof item.toObject === 'function' ? item.toObject() : item;
      return {
        ...data,
        passwordSetupStatus: passwordSetupStatus(usersByProfile.get(String(data._id)) || usersByEmail.get(data.email?.trim().toLowerCase()))
      };
    });
  };
}

function routerFor(resource, controller, rules = [], access = {}) {
  const router = express.Router();
  const readRoles = access.readRoles || ['super_admin', 'admin', 'employee', 'vendor', 'freelancer'];
  const writeRoles = access.writeRoles || adminRoles;
  router.use(protect);
  router.route('/').get(authorizeResource(resource, 'view', ...readRoles), controller.list).post(authorizeResource(resource, 'create', ...writeRoles), rules, validate, controller.create);
  router.route('/:id').get(authorizeResource(resource, 'view', ...readRoles), controller.get).put(authorizeResource(resource, 'edit', ...writeRoles), controller.update).delete(authorizeResource(resource, 'delete', ...writeRoles), controller.remove);
  return router;
}

export const projectRoutes = routerFor('projects',
  createCrudController(Project, {
    populate: 'projectManager employees vendors freelancers candidates',
    filterFields: ['projectType'],
    searchFields: ['name', 'code', 'clientName'],
    searchFieldsForUser: (user) => adminRoles.includes(user.role) ? ['name', 'code', 'clientName'] : ['name', 'code'],
    transformRead: hideAdminOnlyFields(['clientName', 'clientRate']),
    afterCreate: notifyProjectCreated,
    prepareCreate: (req, body) => projectData(body),
    prepareUpdate: (req, body) => projectData(body),
    afterUpdate: removeReplacedProjectFiles,
    // Projects created by the CRM team are visible to every permitted project user.
    // Sensitive client fields are removed by transformRead for non-admin users.
    userScope: () => ({})
  }),
  [body('name').notEmpty(), body('code').notEmpty(), body('clientName').notEmpty()],
  { readRoles: ['super_admin', 'admin', 'employee', 'vendor', 'freelancer', 'candidate'] }
);

projectRoutes.post('/:id/applications', authorize('candidate', 'employee', 'vendor', 'freelancer'), applicationRules, validate, submitProjectApplication);
projectRoutes.get('/:id/applications/mine', authorize('candidate', 'employee', 'vendor', 'freelancer'), getMyProjectApplication);
projectRoutes.get('/:id/applications', authorizeResource('project-applications', 'view', ...adminRoles), listProjectApplications);

export const clientRoutes = routerFor('clients', createCrudController(Client, {
  searchFields: ['name', 'companyName', 'contactPerson', 'email', 'phone']
}), [body('name').trim().notEmpty().withMessage('Client name is required')], { readRoles: adminRoles, writeRoles: adminRoles });

export const candidateRoutes = routerFor('candidates', createCrudController(Candidate, {
  populate: 'assignedProject vendor ownerEmployee',
  searchFields: ['fullName', 'email'],
  languageField: 'language',
  prepareCreate: (req, body) => peopleDataWithUniqueContact(req, body, 'Candidate', peopleOwnedData),
  prepareUpdate: (req, body) => peopleDataWithUniqueContact(req, body, 'Candidate', peopleOwnedData),
  transformRead: maskOtherEmployeeContacts(['email', 'mobile']),
  enrichList: enrichPeopleWithPasswordStatus('linkedCandidate'),
  readScope: (user) => {
    if (user.role === 'candidate') return user.linkedCandidate ? { _id: user.linkedCandidate } : { _id: null };
    if (user.role === 'vendor') return vendorScope(user);
    if (user.role === 'employee') return {};
    return {};
  },
  writeScope: (user) => {
    if (user.role === 'vendor') return vendorScope(user);
    if (user.role === 'employee') return employeeOwnedScope(user);
    return {};
  }
}), [
  body('fullName').notEmpty(),
  body('mobile').notEmpty().withMessage('Mobile number is required')
], { readRoles: ['super_admin', 'admin', 'employee', 'candidate'], writeRoles: employeeManagers });
candidateRoutes.post('/:id/invite', authorize(...employeeManagers), invitePersonRoute(Candidate, inviteCandidate, 'Candidate'));
export const vendorRoutes = routerFor('vendors', createCrudController(Vendor, {
  populate: 'assignedProjects ownerEmployee',
  searchFields: ['agencyName'],
  afterCreate: inviteVendor,
  languageField: 'languagesAvailable',
  prepareCreate: (req, body) => peopleDataWithUniqueContact(req, body, 'Vendor', employeeOwnedData),
  prepareUpdate: (req, body) => peopleDataWithUniqueContact(req, body, 'Vendor', employeeOwnedData),
  transformRead: maskOtherEmployeeContacts(['email', 'phone']),
  enrichList: enrichPeopleWithPasswordStatus('linkedVendor'),
  readScope: (user) => {
    if (user.role === 'vendor') return user.linkedVendor ? { _id: user.linkedVendor } : { _id: null };
    if (user.role === 'employee') return {};
    return {};
  },
  writeScope: (user) => {
    if (user.role === 'vendor') return user.linkedVendor ? { _id: user.linkedVendor } : { _id: null };
    if (user.role === 'employee') return employeeOwnedScope(user);
    return {};
  }
}), [
  body('agencyName').notEmpty()
], { readRoles: ['super_admin', 'admin', 'employee'], writeRoles: employeeManagers });
export const freelancerRoutes = routerFor('freelancers', createCrudController(Freelancer, {
  populate: 'assignedProjects vendor ownerEmployee',
  searchFields: ['name'],
  afterCreate: inviteFreelancer,
  languageField: 'language',
  prepareCreate: (req, body) => peopleDataWithUniqueContact(req, body, 'Freelancer', peopleOwnedData),
  prepareUpdate: (req, body) => peopleDataWithUniqueContact(req, body, 'Freelancer', peopleOwnedData),
  transformRead: maskOtherEmployeeContacts(['email', 'phone']),
  enrichList: enrichPeopleWithPasswordStatus('linkedFreelancer'),
  readScope: (user) => {
    if (user.role === 'vendor') return vendorScope(user);
    if (user.role === 'employee') return {};
    if (user.role === 'freelancer') return user.linkedFreelancer ? { _id: user.linkedFreelancer } : { _id: null };
    return {};
  },
  writeScope: (user) => {
    if (user.role === 'vendor') return vendorScope(user);
    if (user.role === 'employee') return employeeOwnedScope(user);
    if (user.role === 'freelancer') return user.linkedFreelancer ? { _id: user.linkedFreelancer } : { _id: null };
    return {};
  }
}), [
  body('name').notEmpty()
], { readRoles: ['super_admin', 'admin', 'employee'], writeRoles: employeeManagers });
export const employeeRoutes = routerFor('employees', createCrudController(Employee, {
  populate: 'assignedProjects vendor',
  searchFields: ['name', 'employeeId'],
  afterCreate: inviteEmployee,
  prepareCreate: vendorOwnedData,
  prepareUpdate: vendorOwnedData,
  userScope: (user) => {
    if (user.role === 'vendor') return vendorScope(user);
    if (user.role === 'employee') return user.linkedEmployee ? { _id: user.linkedEmployee } : { _id: null };
    return {};
  }
}), [
  body('employeeId').notEmpty(),
  body('name').notEmpty(),
  body('email').isEmail().withMessage('A valid email is required to invite the employee')
], { readRoles: ['super_admin', 'admin', 'employee'], writeRoles: employeeManagers });
employeeRoutes.post('/bulk-import', authorizeResource('employees', 'create', ...employeeManagers), upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      res.status(400);
      throw new Error('Select a CSV or Excel file');
    }
    const ext = req.file.originalname.toLowerCase().split('.').pop();
    if (!['csv', 'xlsx'].includes(ext)) {
      res.status(400);
      throw new Error('Only CSV and XLSX files are supported');
    }
    const { default: ExcelJS } = await import('exceljs');
    const workbook = new ExcelJS.Workbook();
    ext === 'csv'
      ? await workbook.csv.read(req.file.buffer)
      : await workbook.xlsx.read(req.file.buffer);
    const sheet = workbook.worksheets[0];
    if (!sheet) {
      res.status(400);
      throw new Error('The selected spreadsheet is empty');
    }
    const normalize = (value) => String(value ?? '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    const aliases = {
      employeeId: ['employeeid', 'employee', 'id', 'staffid'],
      name: ['name', 'employeename', 'fullname'],
      email: ['email', 'emailaddress', 'emailid'],
      phone: ['phone', 'phonenumber', 'mobile', 'mobileno'],
      department: ['department', 'dept'],
      designation: ['designation', 'jobtitle', 'role'],
      joiningDate: ['joiningdate', 'joindate', 'dateofjoining'],
      currentWorkload: ['currentworkload', 'workload'],
      status: ['status', 'employeestatus']
    };
    const header = sheet.getRow(1).values.slice(1).map((value) => normalize(value));
    const columns = {};
    header.forEach((key, index) => {
      for (const [field, names] of Object.entries(aliases)) {
        if (names.includes(key) && !columns[field]) columns[field] = index + 1;
      }
    });
    if (!columns.employeeId || !columns.name || !columns.email) {
      res.status(400);
      throw new Error('Required headers: Employee ID, Name and Email');
    }
    const text = (row, column) => {
      if (!column) return '';
      const value = row.getCell(column).value;
      if (value instanceof Date) return value.toISOString().slice(0, 10);
      if (value && typeof value === 'object' && typeof value.text === 'string') return value.text.trim();
      if (value && typeof value === 'object' && typeof value.result !== 'undefined') return String(value.result ?? '').trim();
      return String(value ?? '').trim();
    };
    const seenIds = new Set();
    const seenEmails = new Set();
    const created = [];
    const rejected = [];
    for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber += 1) {
      const row = sheet.getRow(rowNumber);
      const employeeId = text(row, columns.employeeId);
      const name = text(row, columns.name);
      const email = text(row, columns.email).toLowerCase();
      if (!employeeId && !name && !email) continue;
      const status = text(row, columns.status) || 'Active';
      const workload = text(row, columns.currentWorkload);
      const joiningDate = text(row, columns.joiningDate);
      let parsedJoiningDate;
      if (joiningDate) {
        parsedJoiningDate = new Date(joiningDate);
        if (Number.isNaN(parsedJoiningDate.getTime())) parsedJoiningDate = undefined;
      }
      const workloadNumber = workload === '' ? 0 : Number(workload);
      const errors = [];
      if (!employeeId) errors.push('Employee ID is required');
      if (!name) errors.push('Name is required');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('Valid email is required');
      if (!['Active', 'Inactive'].includes(status)) errors.push('Status must be Active or Inactive');
      if (!Number.isFinite(workloadNumber) || workloadNumber < 0 || workloadNumber > 100) errors.push('Workload must be between 0 and 100');
      if (joiningDate && !parsedJoiningDate) errors.push('Joining date is invalid');
      if (seenIds.has(employeeId)) errors.push('Duplicate Employee ID in file');
      if (seenEmails.has(email)) errors.push('Duplicate email in file');
      if (employeeId) seenIds.add(employeeId);
      if (email) seenEmails.add(email);
      if (!errors.length) {
        const existingId = await Employee.findOne({ employeeId }).select('_id');
        if (existingId) errors.push('Employee ID already exists');
        if (email) {
          const existingEmail = await Employee.findOne({ email: new RegExp(`^${email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }).select('_id');
          if (existingEmail) errors.push('Email already exists');
          const existingUser = await User.findOne({ email: new RegExp(`^${email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }).select('_id');
          if (existingUser) errors.push('A login account already exists for this email');
        }
      }
      if (!errors.length && email) {
        try {
          await ensureUniquePersonContact({ type: 'Employee', data: { email }, id: null });
        } catch (error) {
          errors.push(error.message);
        }
      }
      if (errors.length) {
        rejected.push({ row: rowNumber, employeeId, name, email, message: errors.join('; ') });
        continue;
      }
      try {
        const employee = await Employee.create({
          employeeId,
          name,
          email,
          phone: text(row, columns.phone),
          department: text(row, columns.department),
          designation: text(row, columns.designation),
          ...(parsedJoiningDate ? { joiningDate: parsedJoiningDate } : {}),
          currentWorkload: workloadNumber,
          status
        });
        created.push(employee);
        setImmediate(() => inviteEmployee(employee).catch((error) => console.error(`Bulk employee invite failed: ${error.message}`)));
      } catch (error) {
        rejected.push({ row: rowNumber, employeeId, name, email, message: error.message });
      }
    }
    res.json({ created: created.length, rejected: rejected.length, results: rejected });
  } catch (error) {
    next(error);
  }
});
employeeRoutes.post('/:id/invite', authorize(...employeeManagers), async (req, res, next) => {
  try {
    const filter = { _id: req.params.id };
    const employee = await Employee.findOne(filter);
    if (!employee) {
      res.status(404);
      throw new Error('Employee not found');
    }
    await inviteEmployee(employee);
    res.json({ message: `Invite email sent to ${employee.email}` });
  } catch (error) {
    next(error);
  }
});

function invitePersonRoute(Model, invite, resourceName) {
  return async (req, res, next) => {
    try {
      const person = await Model.findById(req.params.id);
      if (!person) {
        res.status(404);
        throw new Error(`${resourceName} not found`);
      }
      await invite(person);
      res.json({ message: `Password setup email sent to ${person.email}` });
    } catch (error) {
      next(error);
    }
  };
}

vendorRoutes.post('/:id/invite', authorize(...employeeManagers), invitePersonRoute(Vendor, inviteVendor, 'Vendor'));
freelancerRoutes.post('/:id/invite', authorize(...employeeManagers), invitePersonRoute(Freelancer, inviteFreelancer, 'Freelancer'));

const allocationController = createCrudController(Allocation, {
  populate: 'project employee vendor freelancer candidate',
  userScope: (user) => {
    if (user.role === 'employee') return { employee: user.linkedEmployee };
    if (user.role === 'vendor') return { vendor: user.linkedVendor };
    if (user.role === 'freelancer') return { freelancer: user.linkedFreelancer };
    return {};
  }
});
export const allocationRoutes = express.Router();
allocationRoutes.use(protect);
allocationRoutes.route('/').get(authorizeResource('allocation', 'view', ...employeeManagers), allocationController.list).post(authorizeResource('allocation', 'create', ...adminRoles), createAllocation);
allocationRoutes.post('/:id/send-email', authorizeResource('allocation', 'create', ...adminRoles), sendAllocationEmail);
allocationRoutes.route('/:id').get(authorizeResource('allocation', 'view', ...employeeManagers), allocationController.get).put(authorizeResource('allocation', 'edit', ...adminRoles), allocationController.update).delete(authorizeResource('allocation', 'delete', ...adminRoles), allocationController.remove);

const taskController = createCrudController(Task, {
  populate: 'folder project employee vendor freelancer candidate'
});
const taskFolderController = createCrudController(TaskFolder, {
  populate: 'project',
  searchFields: ['name'],
  prepareCreate: taskFolderData,
  prepareUpdate: taskFolderData
});
export const taskFolderRoutes = express.Router();
taskFolderRoutes.use(protect);
taskFolderRoutes.route('/')
  .get(authorizeResource('tasks', 'view', ...employeeManagers), taskFolderController.list)
  .post(authorizeResource('tasks', 'create', ...employeeManagers), [body('project').notEmpty().withMessage('Project is required')], validate, taskFolderController.create);
taskFolderRoutes.route('/:id')
  .get(authorizeResource('tasks', 'view', ...employeeManagers), taskFolderController.get)
  .put(authorizeResource('tasks', 'edit', ...adminRoles), taskFolderController.update)
  .delete(authorizeResource('tasks', 'delete', ...adminRoles), taskFolderController.remove);
export const taskRoutes = express.Router();
taskRoutes.use(protect);
taskRoutes.route('/').get(authorizeResource('tasks', 'view', ...employeeManagers), taskController.list).post(authorizeResource('tasks', 'create', ...employeeManagers), [body('title').notEmpty(), body('folder').notEmpty()], validate, taskController.create);
taskRoutes.route('/:id')
  .get(authorizeResource('tasks', 'view', ...employeeManagers), taskController.get)
  .put(authorizeResource('tasks', 'edit', ...employeeManagers), taskController.update)
  .delete(authorizeResource('tasks', 'delete', ...employeeManagers), taskController.remove);
export const paymentRoutes = routerFor('payments', createCrudController(Payment, { populate: 'project' }), [body('payeeName').notEmpty(), body('amount').isNumeric()], { readRoles: adminRoles });
export const invoiceRoutes = routerFor('payments', createCrudController(Invoice, { populate: 'project' }), [
  body('invoiceNumber').notEmpty(),
  body('payeeName').notEmpty(),
  body('amount').isNumeric()
], { readRoles: adminRoles });
export const notificationRoutes = routerFor('notifications', createCrudController(Notification, {
  populate: 'user',
  userScope: (user) => ({ user: user._id })
}), [body('title').notEmpty()]);
