import { Response } from 'express';
import { Lead } from '../models/Lead';
import { AuthRequest } from '../middleware/auth';

// @desc    Create new lead
// @route   POST /api/leads
// @access  Private (Admin & Sales)
export const createLead = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, email, status, source } = req.body;

    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authorized' });
      return;
    }

    const lead = await Lead.create({
      name,
      email,
      status: status || 'New',
      source,
      createdBy: req.user._id as any,
    });

    res.status(201).json({
      success: true,
      data: lead,
    });
  } catch (error) {
    console.error('Create lead error:', error);
    res.status(500).json({ success: false, message: 'Server error creating lead' });
  }
};

// @desc    Get all leads with advanced filtering, search, and pagination
// @route   GET /api/leads
// @access  Private
export const getLeads = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authorized' });
      return;
    }

    // Initialize query object
    const query: any = {};

    // Role-based access: sales can only see their own leads, admin sees all
    if (req.user.role === 'sales') {
      query.createdBy = req.user._id;
    }

    // Step 7: Advanced Filtering Query Params
    const { status, source, search, sort } = req.query;

    // Filter by status
    if (status) {
      query.status = status;
    }

    // Filter by source
    if (source) {
      query.source = source;
    }

    // Search by name or email (case-insensitive regex)
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    // Step 8: Pagination Logic
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Determine sorting options
    let sortOption: any = { createdAt: -1 }; // Default: latest first
    if (sort) {
      if (sort === 'oldest') {
        sortOption = { createdAt: 1 };
      } else if (sort === 'name_asc') {
        sortOption = { name: 1 };
      } else if (sort === 'name_desc') {
        sortOption = { name: -1 };
      }
    }

    // Execute query with pagination & sorting
    const totalLeads = await Lead.countDocuments(query);
    const leads = await Lead.find(query)
      .populate('createdBy', 'name email role')
      .sort(sortOption)
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: leads.length,
      pagination: {
        page,
        limit,
        totalPages: Math.ceil(totalLeads / limit),
        totalLeads,
      },
      data: leads,
    });
  } catch (error) {
    console.error('Get leads error:', error);
    res.status(500).json({ success: false, message: 'Server error retrieving leads' });
  }
};

// @desc    Get single lead by ID
// @route   GET /api/leads/:id
// @access  Private
export const getLeadById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authorized' });
      return;
    }

    const lead = await Lead.findById(id).populate('createdBy', 'name email role');

    if (!lead) {
      res.status(404).json({ success: false, message: 'Lead not found' });
      return;
    }

    // Permissions check: Sales can only see their own leads
    if (req.user.role === 'sales' && (lead.createdBy as any)._id.toString() !== req.user._id.toString()) {
      res.status(403).json({ success: false, message: 'Not authorized to view this lead' });
      return;
    }

    res.status(200).json({
      success: true,
      data: lead,
    });
  } catch (error) {
    console.error('Get lead by ID error:', error);
    res.status(500).json({ success: false, message: 'Server error retrieving lead' });
  }
};

// @desc    Update single lead by ID
// @route   PUT /api/leads/:id
// @access  Private
export const updateLead = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, email, status, source } = req.body;

    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authorized' });
      return;
    }

    let lead = await Lead.findById(id);

    if (!lead) {
      res.status(404).json({ success: false, message: 'Lead not found' });
      return;
    }

    // Permissions check: Sales can only update their own leads
    if (req.user.role === 'sales' && lead.createdBy.toString() !== req.user._id.toString()) {
      res.status(403).json({ success: false, message: 'Not authorized to update this lead' });
      return;
    }

    // Fields to update
    const updateData: any = {};
    if (name !== undefined) updateData.name = name;
    if (email !== undefined) updateData.email = email;
    if (status !== undefined) updateData.status = status;
    if (source !== undefined) updateData.source = source;

    lead = await Lead.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }).populate('createdBy', 'name email role');

    res.status(200).json({
      success: true,
      data: lead,
    });
  } catch (error) {
    console.error('Update lead error:', error);
    res.status(500).json({ success: false, message: 'Server error updating lead' });
  }
};

// @desc    Delete single lead by ID
// @route   DELETE /api/leads/:id
// @access  Private
export const deleteLead = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authorized' });
      return;
    }

    const lead = await Lead.findById(id);

    if (!lead) {
      res.status(404).json({ success: false, message: 'Lead not found' });
      return;
    }

    // Permissions check: Sales can only delete their own leads
    if (req.user.role === 'sales' && lead.createdBy.toString() !== req.user._id.toString()) {
      res.status(403).json({ success: false, message: 'Not authorized to delete this lead' });
      return;
    }

    await Lead.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'Lead deleted successfully',
    });
  } catch (error) {
    console.error('Delete lead error:', error);
    res.status(500).json({ success: false, message: 'Server error deleting lead' });
  }
};
