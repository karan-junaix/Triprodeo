import { Router } from 'express';
import * as ctrl from '../controllers/bookings.controller';
import { authenticate, optionalAuthenticate, requirePermission, requireRole } from '../middleware/auth.middleware';
import { PERMISSIONS } from '../constants/permissions';

const router = Router();

router.post('/', optionalAuthenticate, ctrl.create);
router.get('/host/list', authenticate, ctrl.getHostBookings);
router.get('/:id', authenticate, ctrl.getById);
router.patch('/:id/status', authenticate, requirePermission(PERMISSIONS.BOOKING_EDIT), ctrl.updateStatus);
router.get('/admin/all', authenticate, requireRole('admin'), ctrl.listAll);

export default router;
