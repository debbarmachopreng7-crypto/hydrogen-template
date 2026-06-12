import express from 'express';
import multer from 'multer';
import { nanoid } from 'nanoid';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  publicConfig,
  sizes,
  flavors,
  frostings,
  decorations,
} from './data/config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const UPLOADS_DIR = path.join(__dirname, 'public', 'uploads');

const PORT = process.env.PORT || 3000;
const ADMIN_PASSCODE = process.env.ADMIN_PASSCODE || 'akri2026';

for (const dir of [DATA_DIR, UPLOADS_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}
if (!fs.existsSync(ORDERS_FILE)) {
  fs.writeFileSync(ORDERS_FILE, '[]');
}

function readOrders() {
  try {
    return JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function writeOrders(orders) {
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2));
}

const byId = (list) => Object.fromEntries(list.map((o) => [o.id, o]));
const sizeMap = byId(sizes);
const flavorMap = byId(flavors);
const frostingMap = byId(frostings);
const decorationMap = byId(decorations);

// Recompute pricing server-side so the client can't set arbitrary totals.
function priceItem(raw) {
  const size = sizeMap[raw.size];
  const flavor = flavorMap[raw.flavor];
  const frosting = frostingMap[raw.frosting];
  const decoIds = Array.isArray(raw.decorations) ? raw.decorations : [];
  const selectedDecorations = decoIds
    .map((id) => decorationMap[id])
    .filter((d) => d && d.id !== 'none');

  const quantity = Math.max(1, parseInt(raw.quantity, 10) || 1);
  const isCustom = Boolean((size && size.custom) || (flavor && flavor.custom) || raw.isCustom);

  let unitPrice = null;
  const breakdown = [];
  if (!isCustom && size && flavor && frosting) {
    const base = size.price + flavor.price;
    breakdown.push({ label: `${size.label} ${flavor.label}`, price: base });
    if (frosting.price > 0) breakdown.push({ label: frosting.label, price: frosting.price });
    for (const d of selectedDecorations) breakdown.push({ label: d.label, price: d.price });
    unitPrice = breakdown.reduce((sum, b) => sum + b.price, 0);
  }

  return {
    occasion: raw.occasion || '',
    size: raw.size || '',
    sizeLabel: size ? size.label : raw.size || '',
    flavor: raw.flavor || '',
    flavorLabel: flavor ? flavor.label : raw.flavor || '',
    frosting: raw.frosting || '',
    frostingLabel: frosting ? frosting.label : raw.frosting || '',
    decorations: selectedDecorations.map((d) => ({ id: d.id, label: d.label, price: d.price })),
    message: (raw.message || '').toString().slice(0, 200),
    referenceImage: typeof raw.referenceImage === 'string' ? raw.referenceImage : '',
    customDetails: (raw.customDetails || '').toString().slice(0, 500),
    quantity,
    isCustom,
    breakdown,
    unitPrice,
    lineTotal: unitPrice === null ? null : unitPrice * quantity,
  };
}

function priceOrder(rawItems) {
  const items = rawItems.map(priceItem);
  const hasCustom = items.some((i) => i.isCustom);
  const total = items.reduce((sum, i) => sum + (i.lineTotal || 0), 0);
  return { items, total, hasCustom };
}

const app = express();
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOADS_DIR,
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase().slice(0, 10);
      cb(null, `${Date.now()}-${nanoid(8)}${ext}`);
    },
  }),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    cb(null, /^image\//.test(file.mimetype));
  },
});

// ----- Public API -----
app.get('/api/config', (_req, res) => res.json(publicConfig()));

app.post('/api/price', (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  res.json(priceOrder(items));
});

app.post('/api/upload', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No image uploaded.' });
  res.json({ url: `/uploads/${req.file.filename}` });
});

app.post('/api/orders', (req, res) => {
  const body = req.body || {};
  const customer = body.customer || {};
  const name = (customer.name || '').toString().trim();
  const phone = (customer.phone || '').toString().trim();
  const pickupDate = (body.pickupDate || '').toString().trim();
  const pickupTime = (body.pickupTime || '').toString().trim();
  const rawItems = Array.isArray(body.items) ? body.items : [];

  const errors = [];
  if (!name) errors.push('Name is required.');
  if (!phone) errors.push('Phone number is required.');
  if (!pickupDate) errors.push('Pickup date is required.');
  if (!pickupTime) errors.push('Pickup time is required.');
  if (rawItems.length === 0) errors.push('Your cart is empty.');
  if (errors.length) return res.status(400).json({ errors });

  const priced = priceOrder(rawItems);
  const orders = readOrders();
  const order = {
    id: nanoid(10),
    reference: `AKRI-${Date.now().toString(36).toUpperCase()}`,
    createdAt: new Date().toISOString(),
    status: 'pending',
    isCustom: priced.hasCustom,
    customer: {
      name,
      phone,
      email: (customer.email || '').toString().trim(),
    },
    pickupDate,
    pickupTime,
    notes: (body.notes || '').toString().slice(0, 1000),
    items: priced.items,
    total: priced.total,
  };
  orders.push(order);
  writeOrders(orders);
  res.status(201).json({ id: order.id, reference: order.reference });
});

app.get('/api/orders/:id', (req, res) => {
  const order = readOrders().find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  res.json(order);
});

// ----- Admin API (passcode protected) -----
function requireAdmin(req, res, next) {
  const passcode = req.get('x-admin-passcode');
  if (passcode !== ADMIN_PASSCODE) {
    return res.status(401).json({ error: 'Invalid passcode.' });
  }
  next();
}

app.post('/api/admin/login', (req, res) => {
  const passcode = (req.body?.passcode || '').toString();
  if (passcode !== ADMIN_PASSCODE) return res.status(401).json({ error: 'Invalid passcode.' });
  res.json({ ok: true });
});

app.get('/api/admin/orders', requireAdmin, (_req, res) => {
  const orders = readOrders().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json({ orders });
});

app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const status = (req.body?.status || '').toString();
  if (!['pending', 'ready', 'completed'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status.' });
  }
  const orders = readOrders();
  const order = orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  order.status = status;
  writeOrders(orders);
  res.json({ ok: true, order });
});

app.listen(PORT, () => {
  console.log(`Akri Bakes running at http://localhost:${PORT}`);
});
