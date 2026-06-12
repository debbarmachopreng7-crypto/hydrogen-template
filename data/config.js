// Central configuration for Akri Bakes: store info, menu, and cake-builder options.
// Prices are in INR (whole rupees). Edit values here to update the whole site.

export const store = {
  name: 'Akri Bakes',
  tagline: 'Premium Cakes & Patisserie for Every Celebration in Nagaland',
  subtagline: 'Tea House \u2022 Coffee \u2022 French Patisserie \u2022 Pan-Asian Bakery Style',
  address: ['Zion Hospital Road', 'Purana Bazar', 'Dimapur, Nagaland'],
  phone: '8259917757',
  hours: '9:00 AM \u2013 7:00 PM',
  currency: '\u20b9',
};

// Hourly pickup slots based on working hours (9:00 AM \u2013 7:00 PM).
export const pickupTimes = [
  '9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '1:00 PM',
  '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM', '6:00 PM', '7:00 PM',
];

export const occasions = [
  'Birthday', 'Wedding', 'Anniversary', 'Graduation',
  'Church Event', 'Christmas', 'Corporate Event', 'Other',
];

// Base cake price is driven by size. "Custom" sizes are handled as a quote request.
export const sizes = [
  { id: '1lb', label: '1 lb', price: 800 },
  { id: '2lb', label: '2 lb', price: 1500 },
  { id: '3lb', label: '3 lb', price: 2200 },
  { id: '4lb', label: '4 lb', price: 2900 },
  { id: '5lb', label: '5 lb', price: 3600 },
  { id: 'custom', label: 'Custom', price: 0, custom: true },
];

// Flavors pulled from the menu. Some premium flavors add a surcharge.
export const flavors = [
  { id: 'dark-chocolate-truffle', label: 'Dark Chocolate Truffle', price: 200 },
  { id: 'red-velvet', label: 'Red Velvet', price: 0 },
  { id: 'white-forest', label: 'White Forest', price: 0 },
  { id: 'blueberry', label: 'Blueberry', price: 150 },
  { id: 'tiramisu', label: 'Tiramisu', price: 300 },
  { id: 'russian-honey-cake', label: 'Russian Honey Cake', price: 350 },
  { id: 'lemon-meringue', label: 'Lemon Meringue', price: 250 },
  { id: 'lotus-biscoff', label: 'Lotus Biscoff', price: 300 },
  { id: 'new-york-cheesecake', label: 'New York Cheesecake', price: 400 },
  { id: 'custom-flavor', label: 'Custom Flavor', price: 0, custom: true },
];

export const frostings = [
  { id: 'buttercream', label: 'Buttercream', price: 0 },
  { id: 'fresh-cream', label: 'Fresh Cream', price: 0 },
  { id: 'cream-cheese', label: 'Cream Cheese Frosting', price: 150 },
  { id: 'chocolate-ganache', label: 'Chocolate Ganache', price: 200 },
  { id: 'fondant', label: 'Fondant', price: 400 },
];

// Decorations are multi-select add-ons.
export const decorations = [
  { id: 'none', label: 'None', price: 0 },
  { id: 'photo-cake', label: 'Photo Cake', price: 300 },
  { id: 'fresh-flowers', label: 'Fresh Flowers', price: 200 },
  { id: 'premium-chocolate', label: 'Premium Chocolate Decoration', price: 250 },
  { id: 'fondant-theme', label: 'Fondant Theme', price: 500 },
  { id: 'custom-topper', label: 'Custom Topper', price: 150 },
];

// Menu shown on the Menu / Cakes pages. "from" price = 1 lb base + flavor surcharge.
export const menu = flavors
  .filter((f) => !f.custom)
  .map((f) => ({
    id: f.id,
    name: /cake$/i.test(f.label) ? f.label : `${f.label} Cake`,
    flavor: f.label,
    from: sizes[0].price + f.price,
    description: cakeDescription(f.id),
  }));

function cakeDescription(id) {
  const map = {
    'dark-chocolate-truffle': 'Rich dark chocolate sponge layered with silky chocolate truffle.',
    'red-velvet': 'Classic red velvet with a hint of cocoa and smooth cream cheese.',
    'white-forest': 'Vanilla sponge, whipped cream and cherries with white chocolate.',
    blueberry: 'Soft sponge folded with sweet-tart blueberry compote.',
    tiramisu: 'Coffee-soaked layers with mascarpone cream and cocoa dusting.',
    'russian-honey-cake': 'Delicate honey layers with light sour-cream frosting (Medovik).',
    'lemon-meringue': 'Zesty lemon curd topped with toasted meringue.',
    'lotus-biscoff': 'Caramelised Biscoff crumb and smooth Biscoff cream.',
    'new-york-cheesecake': 'Dense, creamy baked cheesecake on a buttery base.',
  };
  return map[id] || 'Freshly baked to order at Akri Bakes.';
}

export const celebrations = [
  { title: 'Birthdays', blurb: 'Make their day unforgettable with a custom birthday cake.' },
  { title: 'Weddings', blurb: 'Elegant tiered cakes designed for your special day.' },
  { title: 'Church Events', blurb: 'Beautiful cakes for baptisms, communions and gatherings.' },
  { title: 'Graduations', blurb: 'Celebrate the achievement with a personalised cake.' },
  { title: 'Christmas Celebrations', blurb: 'Festive flavours and seasonal decorations.' },
  { title: 'Family Gatherings', blurb: 'Treats that bring everyone to the table.' },
];

export function publicConfig() {
  return {
    store,
    pickupTimes,
    occasions,
    sizes,
    flavors,
    frostings,
    decorations,
    menu,
    celebrations,
  };
}
