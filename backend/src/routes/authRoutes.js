import express from 'express';
import { forgotPassword, forgotPasswordRules, login, loginRules, me, register, registerRules, resetPassword, resetPasswordRules, setPassword, setPasswordRules, updateProfile, updateProfileRules, validateInvite } from '../controllers/authController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { onboardingRules, submitOnboarding } from '../controllers/onboardingController.js';

const router = express.Router();

router.post('/login', loginRules, validate, login);
router.post('/forgot-password', forgotPasswordRules, validate, forgotPassword);
router.post('/reset-password', resetPasswordRules, validate, resetPassword);
router.post('/onboard', onboardingRules, validate, submitOnboarding);
router.get('/invite/:token', validateInvite);
router.post('/set-password', setPasswordRules, validate, setPassword);
router.get('/me', protect, me);
router.post('/logout', protect, async (req, res, next) => {
  try {
    if (!req.authSessionId) {
      res.status(401);
      throw new Error('An authenticated user session is required to log out');
    }
    const { default: User } = await import('../models/User.js');
    await User.updateOne({ _id: req.user._id }, { $pull: { sessions: { sessionId: req.authSessionId } } });
    await User.updateOne(
      { _id: req.user._id, activeSessionId: req.authSessionId },
      { $unset: { activeSessionId: 1, activeSessionExpiresAt: 1 } }
    );
    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
});
router.put('/profile', protect, updateProfileRules, validate, updateProfile);
router.post('/register', protect, authorize('super_admin', 'admin'), registerRules, validate, register);

export default router;
