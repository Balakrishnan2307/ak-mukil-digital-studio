const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  user_id: { type: String, unique: true, sparse: true, uppercase: true, trim: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, default: '' },
  address: { type: String, default: '' },
  password_hash: { type: String, required: true },
  role: { type: String, enum: ['admin', 'staff', 'customer'], default: 'customer' },
  active: { type: Boolean, default: true },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  description: { type: String, default: '' },
  details_prompt: { type: String, default: '' },
  image: { type: String, default: '' },
  display_order: { type: Number, default: 0 },
  active: { type: Boolean, default: true },
});

const productSchema = new mongoose.Schema({
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  sku: { type: String, unique: true, sparse: true },
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  item_type: { type: String, enum: ['product', 'custom_print', 'booking', 'album', 'frame'], default: 'product' },
  short_description: { type: String, default: '' },
  description: { type: String, default: '' },
  price: { type: Number, required: true, default: 0 },
  compare_price: { type: Number, default: null },
  stock_qty: { type: Number, default: 25 },
  low_stock_threshold: { type: Number, default: 5 },
  stock_status: { type: String, enum: ['In Stock', 'Low Stock', 'Out of Stock', 'Made to Order'], default: 'In Stock' },
  options: { type: [String], default: [] },
  custom_fields: { type: [String], default: [] },
  turnaround: { type: String, default: '' },
  image: { type: String, default: '/images/fancy-store.jpg' },
  featured: { type: Boolean, default: false },
  active: { type: Boolean, default: true },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

const couponSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  discount_type: { type: String, enum: ['percent', 'flat'], default: 'percent' },
  discount_value: { type: Number, default: 10 },
  min_order: { type: Number, default: 0 },
  active: { type: Boolean, default: true },
});

const orderItemSchema = new mongoose.Schema({
  product_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
  item_name: { type: String, required: true },
  quantity: { type: Number, required: true, default: 1 },
  unit_price: { type: Number, required: true, default: 0 },
  customisation: { type: mongoose.Schema.Types.Mixed, default: {} },
  attachment_path: { type: String, default: '' },
}, { _id: true });

const orderSchema = new mongoose.Schema({
  order_code: { type: String, required: true, unique: true },
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  customer_name: { type: String, required: true },
  phone: { type: String, required: true },
  email: { type: String, default: '' },
  delivery_type: { type: String, enum: ['Delivery', 'Local Pickup', 'Service at Venue'], default: 'Local Pickup' },
  address: { type: String, default: '' },
  coupon_code: { type: String, default: '' },
  customer_notes: { type: String, default: '' },
  internal_notes: { type: String, default: '' },
  subtotal: { type: Number, default: 0 },
  delivery_charge: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  total_amount: { type: Number, default: 0 },
  currency: { type: String, default: 'INR' },
  order_status: { type: String, enum: ['Pending payment', 'Processing', 'On hold', 'Completed', 'Cancelled', 'Refunded'], default: 'Pending payment' },
  production_stage: { type: String, enum: ['Design Received', 'Design Approved', 'In Production', 'Ready', 'Delivered', 'Not Applicable'], default: 'Design Received' },
  payment_method: { type: String, enum: ['razorpay', 'cod'], default: 'razorpay' },
  payment_status: { type: String, enum: ['Pending', 'Paid', 'Failed', 'Refunded'], default: 'Pending' },
  shiprocket_order_id: { type: String, default: '' },
  shiprocket_shipment_id: { type: String, default: '' },
  awb_code: { type: String, default: '' },
  courier_name: { type: String, default: '' },
  estimated_delivery: { type: String, default: '' },
  tracking_url: { type: String, default: '' },
  items: { type: [orderItemSchema], default: [] },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

const paymentSchema = new mongoose.Schema({
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  order_code: { type: String, default: '' },
  customer_name: { type: String, default: '' },
  gateway: { type: String, default: 'razorpay' },
  gateway_order_id: { type: String, default: '' },
  gateway_payment_id: { type: String, default: '' },
  gateway_signature: { type: String, default: '' },
  amount: { type: Number, default: 0 },
  currency: { type: String, default: 'INR' },
  status: { type: String, enum: ['Created', 'Paid', 'Failed', 'Refunded'], default: 'Created' },
  verified_at: { type: Date, default: null },
  raw_event_id: { type: String, default: '' },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

const enquirySchema = new mongoose.Schema({
  enquiry_code: { type: String, required: true, unique: true },
  customer_name: { type: String, required: true },
  phone: { type: String, required: true },
  email: { type: String, default: '' },
  category: { type: String, default: 'General' },
  event_date: { type: String, default: '' },
  preferred_time: { type: String, default: '' },
  venue: { type: String, default: '' },
  message: { type: String, required: true },
  attachment_path: { type: String, default: '' },
  status: { type: String, enum: ['New', 'Contacted', 'Confirmed', 'Quoted', 'Closed'], default: 'New' },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

const reviewSchema = new mongoose.Schema({
  customer_name: { type: String, required: true },
  label: { type: String, default: '' },
  quote: { type: String, required: true },
  rating: { type: Number, default: 5 },
  active: { type: Boolean, default: true },
});

const settingSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  value: { type: String, default: '' },
});

const auditLogSchema = new mongoose.Schema({
  actor_name: { type: String, default: 'System' },
  action: { type: String, required: true },
  entity: { type: String, required: true },
  details: { type: String, default: '' },
}, { timestamps: { createdAt: 'created_at', updatedAt: false } });

const pendingAdminSchema = new mongoose.Schema({
  token: { type: String, required: true, unique: true, index: true },
  user_id: { type: String, required: true, uppercase: true, trim: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  phone: { type: String, default: '' },
  password_hash: { type: String, required: true },
  expires_at: { type: Date, required: true, expires: 0 },
}, { timestamps: { createdAt: 'created_at', updatedAt: false } });

module.exports = {
  User: mongoose.model('User', userSchema),
  Category: mongoose.model('Category', categorySchema),
  Product: mongoose.model('Product', productSchema),
  Coupon: mongoose.model('Coupon', couponSchema),
  Order: mongoose.model('Order', orderSchema),
  Payment: mongoose.model('Payment', paymentSchema),
  Enquiry: mongoose.model('Enquiry', enquirySchema),
  Review: mongoose.model('Review', reviewSchema),
  Setting: mongoose.model('Setting', settingSchema),
  AuditLog: mongoose.model('AuditLog', auditLogSchema),
  PendingAdmin: mongoose.model('PendingAdmin', pendingAdminSchema),
};
