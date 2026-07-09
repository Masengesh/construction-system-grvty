// Central configuration for all 10 CMS modules.
// Each module defines its Supabase table, form fields, and visible table columns.

export const MODULE_CONFIG = {
  projects: {
    label: 'Projects',
    table: 'projects',
    icon: 'Building2',
    color: 'sky',
    fields: [
      { key: 'name', label: 'Project Name', type: 'text', required: true },
      { key: 'description', label: 'Description', type: 'textarea' },
      { key: 'location', label: 'Location', type: 'text' },
      { key: 'budget', label: 'Budget ($)', type: 'number' },
      { key: 'start_date', label: 'Start Date', type: 'date' },
      { key: 'end_date', label: 'End Date', type: 'date' },
    ],
    columns: [
      { key: 'name', label: 'Project Name' },
      { key: 'location', label: 'Location' },
      { key: 'budget', label: 'Budget', format: 'currency' },
      { key: 'start_date', label: 'Start Date', format: 'date' },
      { key: 'end_date', label: 'End Date', format: 'date' },
    ],
  },

  tasks: {
    label: 'Tasks',
    table: 'tasks',
    icon: 'CheckSquare',
    color: 'violet',
    fields: [
      { key: 'title', label: 'Task Title', type: 'text', required: true },
      { key: 'description', label: 'Description', type: 'textarea' },
      { key: 'assigned_to', label: 'Assigned To', type: 'text' },
      { key: 'due_date', label: 'Due Date', type: 'date' },
      {
        key: 'priority', label: 'Priority', type: 'select',
        options: ['low', 'medium', 'high'],
      },
    ],
    columns: [
      { key: 'title', label: 'Title' },
      { key: 'assigned_to', label: 'Assigned To' },
      { key: 'due_date', label: 'Due Date', format: 'date' },
      { key: 'priority', label: 'Priority', format: 'badge' },
    ],
  },

  boq: {
    label: 'BOQ',
    table: 'boq',
    icon: 'FileText',
    color: 'amber',
    fields: [
      { key: 'item_name', label: 'Item Name', type: 'text', required: true },
      { key: 'unit', label: 'Unit', type: 'text' },
      { key: 'quantity', label: 'Quantity', type: 'number' },
      { key: 'unit_rate', label: 'Unit Rate ($)', type: 'number' },
      { key: 'total_amount', label: 'Total Amount ($)', type: 'number' },
    ],
    columns: [
      { key: 'item_name', label: 'Item Name' },
      { key: 'unit', label: 'Unit' },
      { key: 'quantity', label: 'Qty' },
      { key: 'unit_rate', label: 'Rate', format: 'currency' },
      { key: 'total_amount', label: 'Total', format: 'currency' },
    ],
  },

  measurements: {
    label: 'Measurements',
    table: 'measurements',
    icon: 'Ruler',
    color: 'teal',
    fields: [
      { key: 'description', label: 'Description', type: 'text', required: true },
      { key: 'location', label: 'Location', type: 'text' },
      { key: 'length', label: 'Length', type: 'number' },
      { key: 'width', label: 'Width', type: 'number' },
      { key: 'height', label: 'Height', type: 'number' },
      { key: 'unit', label: 'Unit (m/ft/cm)', type: 'text' },
    ],
    columns: [
      { key: 'description', label: 'Description' },
      { key: 'location', label: 'Location' },
      { key: 'length', label: 'L' },
      { key: 'width', label: 'W' },
      { key: 'height', label: 'H' },
      { key: 'unit', label: 'Unit' },
    ],
  },

  labor: {
    label: 'Labor',
    table: 'labor',
    icon: 'Users',
    color: 'orange',
    fields: [
      { key: 'worker_name', label: 'Worker Name', type: 'text', required: true },
      { key: 'trade', label: 'Trade / Skill', type: 'text' },
      { key: 'days_worked', label: 'Days Worked', type: 'number' },
      { key: 'daily_rate', label: 'Daily Rate ($)', type: 'number' },
      { key: 'total_cost', label: 'Total Cost ($)', type: 'number' },
    ],
    columns: [
      { key: 'worker_name', label: 'Worker' },
      { key: 'trade', label: 'Trade' },
      { key: 'days_worked', label: 'Days' },
      { key: 'daily_rate', label: 'Daily Rate', format: 'currency' },
      { key: 'total_cost', label: 'Total', format: 'currency' },
    ],
  },

  resources: {
    label: 'Resources',
    table: 'resources',
    icon: 'Package',
    color: 'indigo',
    fields: [
      { key: 'resource_name', label: 'Resource Name', type: 'text', required: true },
      { key: 'category', label: 'Category', type: 'text' },
      { key: 'quantity', label: 'Quantity', type: 'number' },
      { key: 'unit', label: 'Unit', type: 'text' },
      { key: 'cost', label: 'Cost ($)', type: 'number' },
    ],
    columns: [
      { key: 'resource_name', label: 'Resource' },
      { key: 'category', label: 'Category' },
      { key: 'quantity', label: 'Qty' },
      { key: 'unit', label: 'Unit' },
      { key: 'cost', label: 'Cost', format: 'currency' },
    ],
  },

  procurement: {
    label: 'Procurement',
    table: 'procurement',
    icon: 'ShoppingCart',
    color: 'rose',
    fields: [
      { key: 'item_name', label: 'Item Name', type: 'text', required: true },
      { key: 'supplier', label: 'Supplier', type: 'text' },
      { key: 'quantity', label: 'Quantity', type: 'number' },
      { key: 'unit_price', label: 'Unit Price ($)', type: 'number' },
      { key: 'total_price', label: 'Total Price ($)', type: 'number' },
      { key: 'order_date', label: 'Order Date', type: 'date' },
      { key: 'delivery_date', label: 'Delivery Date', type: 'date' },
    ],
    columns: [
      { key: 'item_name', label: 'Item' },
      { key: 'supplier', label: 'Supplier' },
      { key: 'quantity', label: 'Qty' },
      { key: 'total_price', label: 'Total', format: 'currency' },
      { key: 'delivery_date', label: 'Delivery', format: 'date' },
    ],
  },

  quality: {
    label: 'Quality',
    table: 'quality',
    icon: 'ShieldCheck',
    color: 'green',
    fields: [
      { key: 'inspection_type', label: 'Inspection Type', type: 'text', required: true },
      { key: 'inspector_name', label: 'Inspector Name', type: 'text' },
      { key: 'location', label: 'Location', type: 'text' },
      {
        key: 'result', label: 'Result', type: 'select',
        options: ['Pass', 'Fail', 'Pending Review'],
      },
      { key: 'remarks', label: 'Remarks', type: 'textarea' },
      { key: 'inspection_date', label: 'Inspection Date', type: 'date' },
    ],
    columns: [
      { key: 'inspection_type', label: 'Type' },
      { key: 'inspector_name', label: 'Inspector' },
      { key: 'location', label: 'Location' },
      { key: 'result', label: 'Result', format: 'badge' },
      { key: 'inspection_date', label: 'Date', format: 'date' },
    ],
  },

  finance: {
    label: 'Finance',
    table: 'finance',
    icon: 'DollarSign',
    color: 'emerald',
    fields: [
      {
        key: 'transaction_type', label: 'Transaction Type', type: 'select', required: true,
        options: ['Income', 'Expense', 'Payment', 'Refund'],
      },
      { key: 'category', label: 'Category', type: 'text' },
      { key: 'amount', label: 'Amount ($)', type: 'number' },
      { key: 'description', label: 'Description', type: 'textarea' },
      { key: 'transaction_date', label: 'Transaction Date', type: 'date' },
    ],
    columns: [
      { key: 'transaction_type', label: 'Type', format: 'badge' },
      { key: 'category', label: 'Category' },
      { key: 'amount', label: 'Amount', format: 'currency' },
      { key: 'description', label: 'Description' },
      { key: 'transaction_date', label: 'Date', format: 'date' },
    ],
  },

  reports: {
    label: 'Reports',
    table: 'reports',
    icon: 'BarChart2',
    color: 'cyan',
    fields: [
      { key: 'title', label: 'Report Title', type: 'text', required: true },
      {
        key: 'report_type', label: 'Report Type', type: 'select',
        options: ['Progress', 'Financial', 'Safety', 'Quality', 'Weekly', 'Monthly'],
      },
      { key: 'content', label: 'Report Content', type: 'textarea' },
    ],
    columns: [
      { key: 'title', label: 'Title' },
      { key: 'report_type', label: 'Type', format: 'badge' },
      { key: 'created_at', label: 'Created', format: 'date' },
    ],
  },
};

export const MODULES = Object.keys(MODULE_CONFIG);

// Valid Supabase table names for security validation
export const VALID_TABLES = new Set(
  Object.values(MODULE_CONFIG).map((m) => m.table)
);
