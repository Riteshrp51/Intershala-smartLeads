import { Router } from 'express';
import {
  createLead,
  getLeads,
  getLeadById,
  updateLead,
  deleteLead,
} from '../controllers/lead.controller';
import { createLeadValidator, updateLeadValidator } from '../validators/lead.validator';
import { validateRequest } from '../middleware/validate';
import { protect, authorizeRoles } from '../middleware/auth';

const router = Router();

// Apply protect middleware to all lead routes
router.use(protect);

// POST /api/leads & GET /api/leads
router.post('/', createLeadValidator, validateRequest, createLead);
router.get('/', getLeads);

// GET /api/leads/:id, PUT /api/leads/:id, & DELETE /api/leads/:id
router.get('/:id', getLeadById);
router.put('/:id', updateLeadValidator, validateRequest, updateLead);
router.delete('/:id', authorizeRoles('admin'), deleteLead);

export default router;
