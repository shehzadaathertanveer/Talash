export const CATEGORIES = [
  {
    value: 'electronics',
    label: 'Electronics',
    emoji: '💻',
    badge: 'border-sky-400/20 bg-sky-400/10 text-sky-300',
  },
  {
    value: 'vehicles',
    label: 'Vehicles',
    emoji: '🚗',
    badge: 'border-orange-400/20 bg-orange-400/10 text-orange-300',
  },
  {
    value: 'property',
    label: 'Property',
    emoji: '🏠',
    badge: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300',
  },
  {
    value: 'jobs',
    label: 'Jobs',
    emoji: '💼',
    badge: 'border-violet-400/20 bg-violet-400/10 text-violet-300',
  },
  {
    value: 'services',
    label: 'Services',
    emoji: '🛠️',
    badge: 'border-amber-400/20 bg-amber-400/10 text-amber-300',
  },
  {
    value: 'furniture',
    label: 'Furniture',
    emoji: '🛋️',
    badge: 'border-rose-400/20 bg-rose-400/10 text-rose-300',
  },
  {
    value: 'fashion',
    label: 'Fashion',
    emoji: '👕',
    badge: 'border-pink-400/20 bg-pink-400/10 text-pink-300',
  },
  {
    value: 'books',
    label: 'Books',
    emoji: '📚',
    badge: 'border-teal-400/20 bg-teal-400/10 text-teal-300',
  },
  {
    value: 'other',
    label: 'Other',
    emoji: '📦',
    badge: 'border-zinc-400/20 bg-zinc-400/10 text-zinc-300',
  },
];

export const getCategory = (value) =>
  CATEGORIES.find((category) => category.value === value) ?? CATEGORIES[CATEGORIES.length - 1];
