import { p1Customers } from '@/services/p1/p1Customers';
import { p1Memberships } from '@/services/p1/p1Memberships';
import { p1Reports } from '@/services/p1/p1Reports';
import { p1Inventory } from '@/services/p1/p1Inventory';
import { p1Financials } from '@/services/p1/p1Financials';

export const p1Service = {
  ...p1Customers,
  ...p1Memberships,
  ...p1Reports,
  ...p1Inventory,
  ...p1Financials,
};
