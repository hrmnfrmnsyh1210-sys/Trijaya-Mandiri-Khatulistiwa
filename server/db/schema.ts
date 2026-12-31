import {
  boolean,
  int,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/mysql-core'

export const adminUsers = mysqlTable('admin_users', {
  id: int('id').autoincrement().primaryKey(),
  email: varchar('email', { length: 190 }).notNull().unique(),
  name: varchar('name', { length: 120 }).notNull().default('Administrator'),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  lastLoginAt: timestamp('last_login_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
})

export const siteSettings = mysqlTable('site_settings', {
  key: varchar('key', { length: 80 }).primaryKey(),
  value: text('value').notNull(),
  updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
})

export const services = mysqlTable('services', {
  id: int('id').autoincrement().primaryKey(),
  number: varchar('number', { length: 8 }).notNull().default('01'),
  title: varchar('title', { length: 160 }).notNull(),
  tag: varchar('tag', { length: 160 }).notNull().default(''),
  description: text('description').notNull(),
  icon: varchar('icon', { length: 32 }).notNull().default('truck'),
  featured: boolean('featured').notNull().default(false),
  sortOrder: int('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
})

export const processSteps = mysqlTable('process_steps', {
  id: int('id').autoincrement().primaryKey(),
  number: varchar('number', { length: 8 }).notNull().default('01'),
  title: varchar('title', { length: 160 }).notNull(),
  description: text('description').notNull(),
  icon: varchar('icon', { length: 32 }).notNull().default('message'),
  featured: boolean('featured').notNull().default(false),
  sortOrder: int('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
})

export const advantages = mysqlTable('advantages', {
  id: int('id').autoincrement().primaryKey(),
  number: varchar('number', { length: 8 }).notNull().default('01'),
  title: varchar('title', { length: 160 }).notNull(),
  description: text('description').notNull(),
  icon: varchar('icon', { length: 32 }).notNull().default('shield'),
  sortOrder: int('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
})

export const inquiries = mysqlTable('inquiries', {
  id: int('id').autoincrement().primaryKey(),
  name: varchar('name', { length: 120 }).notNull(),
  phone: varchar('phone', { length: 40 }).notNull(),
  origin: varchar('origin', { length: 160 }).notNull().default(''),
  destination: varchar('destination', { length: 160 }).notNull().default(''),
  service: varchar('service', { length: 160 }).notNull().default(''),
  message: text('message').notNull(),
  status: varchar('status', { length: 20 }).notNull().default('baru'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
})

export const customers = mysqlTable('customers', {
  id: int('id').autoincrement().primaryKey(),
  name: varchar('name', { length: 190 }).notNull(),
  contactName: varchar('contact_name', { length: 120 }).notNull().default(''),
  phone: varchar('phone', { length: 40 }).notNull().default(''),
  email: varchar('email', { length: 190 }).notNull().default(''),
  address: text('address').notNull(),
  notes: text('notes').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
})

export const documents = mysqlTable('documents', {
  id: int('id').autoincrement().primaryKey(),
  type: varchar('type', { length: 20 }).notNull(),
  number: varchar('number', { length: 60 }).notNull(),
  docDate: varchar('doc_date', { length: 10 }).notNull(),
  status: varchar('status', { length: 20 }).notNull().default('draft'),
  customerId: int('customer_id'),
  customerName: varchar('customer_name', { length: 190 }).notNull(),
  customerAttn: varchar('customer_attn', { length: 190 }).notNull().default(''),
  customerAddress: text('customer_address').notNull(),
  customerPhone: varchar('customer_phone', { length: 40 }).notNull().default(''),
  customerEmail: varchar('customer_email', { length: 190 }).notNull().default(''),
  subject: varchar('subject', { length: 190 }).notNull().default(''),
  intro: text('intro').notNull(),
  closing: text('closing').notNull(),
  notes: text('notes').notNull(),
  items: text('items').notNull(),
  subtotal: varchar('subtotal', { length: 24 }).notNull().default('0'),
  discount: varchar('discount', { length: 24 }).notNull().default('0'),
  taxPercent: varchar('tax_percent', { length: 12 }).notNull().default('0'),
  taxAmount: varchar('tax_amount', { length: 24 }).notNull().default('0'),
  total: varchar('total', { length: 24 }).notNull().default('0'),
  paidAmount: varchar('paid_amount', { length: 24 }).notNull().default('0'),
  sourceQuotationId: int('source_quotation_id'),
  convertedInvoiceId: int('converted_invoice_id'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
})

export const vehicles = mysqlTable('vehicles', {
  id: int('id').autoincrement().primaryKey(),
  plateNumber: varchar('plate_number', { length: 24 }).notNull().unique(),
  name: varchar('name', { length: 120 }).notNull(),
  type: varchar('type', { length: 60 }).notNull().default(''),
  driverName: varchar('driver_name', { length: 120 }).notNull().default(''),
  notes: text('notes').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
})

export const vehicleExpenses = mysqlTable('vehicle_expenses', {
  id: int('id').autoincrement().primaryKey(),
  vehicleId: int('vehicle_id'),
  expenseDate: varchar('expense_date', { length: 10 }).notNull(),
  category: varchar('category', { length: 32 }).notNull(),
  amount: varchar('amount', { length: 24 }).notNull().default('0'),
  odometer: int('odometer'),
  driverName: varchar('driver_name', { length: 120 }).notNull().default(''),
  vendor: varchar('vendor', { length: 160 }).notNull().default(''),
  description: varchar('description', { length: 300 }).notNull().default(''),
  notes: text('notes').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
})

export const containerProofJobs = mysqlTable('container_proof_jobs', {
  id: int('id').autoincrement().primaryKey(),
  token: varchar('token', { length: 48 }).notNull().unique(),
  shareToken: varchar('share_token', { length: 48 }).notNull().unique(),
  containerNo: varchar('container_no', { length: 60 }).notNull(),
  vehicleId: int('vehicle_id'),
  driverName: varchar('driver_name', { length: 120 }).notNull().default(''),
  driverPhone: varchar('driver_phone', { length: 40 }).notNull().default(''),
  customerName: varchar('customer_name', { length: 190 }).notNull().default(''),
  origin: varchar('origin', { length: 160 }).notNull().default(''),
  destination: varchar('destination', { length: 160 }).notNull().default(''),
  status: varchar('status', { length: 24 }).notNull().default('aktif'),
  notes: text('notes').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
})

export const containerProofPhotos = mysqlTable('container_proof_photos', {
  id: int('id').autoincrement().primaryKey(),
  jobId: int('job_id').notNull(),
  stage: varchar('stage', { length: 24 }).notNull(),
  storageKey: varchar('storage_key', { length: 255 }).notNull(),
  mimeType: varchar('mime_type', { length: 60 }).notNull().default('image/jpeg'),
  fileSize: int('file_size').notNull().default(0),
  latitude: varchar('latitude', { length: 24 }).notNull(),
  longitude: varchar('longitude', { length: 24 }).notNull(),
  accuracyMeters: int('accuracy_meters').notNull().default(0),
  capturedAt: varchar('captured_at', { length: 40 }).notNull(),
  notes: text('notes').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const driverLoads = mysqlTable('driver_loads', {
  id: int('id').autoincrement().primaryKey(),
  loadDate: varchar('load_date', { length: 10 }).notNull(),
  driverName: varchar('driver_name', { length: 120 }).notNull(),
  containerSize: varchar('container_size', { length: 16 }).notNull(),
  destination: varchar('destination', { length: 190 }).notNull(),
  containerNo: varchar('container_no', { length: 60 }).notNull().default(''),
  ownerName: varchar('owner_name', { length: 190 }).notNull().default(''),
  vehicleId: int('vehicle_id'),
  driverFee: varchar('driver_fee', { length: 24 }).notNull().default('0'),
  paymentStatus: varchar('payment_status', { length: 24 }).notNull().default('belum_dibayar'),
  notes: text('notes').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
})

export const driverLoans = mysqlTable('driver_loans', {
  id: int('id').autoincrement().primaryKey(),
  loanDate: varchar('loan_date', { length: 10 }).notNull(),
  driverName: varchar('driver_name', { length: 120 }).notNull(),
  amount: varchar('amount', { length: 24 }).notNull().default('0'),
  notes: text('notes').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
})

export const driverLoadPhotos = mysqlTable('driver_load_photos', {
  id: int('id').autoincrement().primaryKey(),
  loadId: int('load_id').notNull(),
  storageKey: varchar('storage_key', { length: 255 }).notNull(),
  fileName: varchar('file_name', { length: 180 }).notNull().default(''),
  mimeType: varchar('mime_type', { length: 60 }).notNull().default('image/jpeg'),
  fileSize: int('file_size').notNull().default(0),
  caption: varchar('caption', { length: 255 }).notNull().default(''),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})
