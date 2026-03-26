import 'dotenv/config';

export const users = [
  {
    country: 'ar',
    label: 'Argentina',
    email: process.env.USER_AR_EMAIL,
  },
  {
    country: 'aruba',
    label: 'Aruba',
    email: process.env.USER_ARUBA_EMAIL,
  },
  {
    country: 'hn',
    label: 'Honduras',
    email: process.env.USER_HN_EMAIL,
  },
];
