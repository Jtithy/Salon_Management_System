/* Demo data for the men's grooming lounge. Names are locale keys so they switch with the language. */
const at = (h, m = 0, dayOffset = 0) => { const d = new Date(); d.setDate(d.getDate() + dayOffset); d.setHours(h, m, 0, 0); return d; };

export function createSeed() {
  return {
    settings: { salonName: null, mode: "mens" },
    dayClosed: false,
    seq: { token: 104, invoice: 1043, customer: 100, service: 100, staff: 100, product: 100, booking: 100 },

    services: [
      { id: 1, nameKey: "demo.services.classicHaircut", catKey: "cat.hair", duration: 25, price: 350, icon: "✂" },
      { id: 2, nameKey: "demo.services.beardTrim", catKey: "cat.grooming", duration: 15, price: 200, icon: "⌁" },
      { id: 3, nameKey: "demo.services.haircutBeard", catKey: "cat.combo", duration: 35, price: 500, icon: "✦" },
      { id: 4, nameKey: "demo.services.hotTowelShave", catKey: "cat.shave", duration: 20, price: 250, icon: "≈" },
      { id: 5, nameKey: "demo.services.charcoalFacial", catKey: "cat.skincare", duration: 30, price: 650, icon: "◉" },
      { id: 6, nameKey: "demo.services.hairWash", catKey: "cat.hair", duration: 15, price: 150, icon: "≋" },
      { id: 7, nameKey: "demo.services.hairColor", catKey: "cat.hair", duration: 45, price: 900, icon: "◐" },
      { id: 8, nameKey: "demo.services.headMassage", catKey: "cat.spa", duration: 20, price: 300, icon: "◎" },
      { id: 9, nameKey: "demo.services.keratin", catKey: "cat.treatment", duration: 90, price: 2500, icon: "✧" }
    ],

    staff: [
      { id: "s1", nameKey: "demo.staff.kamal", roleKey: "role.seniorBarber", commission: 15, status: "on_duty", baseEarnings: 580 },
      { id: "s2", nameKey: "demo.staff.rafi", roleKey: "role.stylist", commission: 15, status: "on_duty", baseEarnings: 460 },
      { id: "s3", nameKey: "demo.staff.hasan", roleKey: "role.facialSpecialist", commission: 12, status: "on_duty", baseEarnings: 330 },
      { id: "s4", nameKey: "demo.staff.imran", roleKey: "role.barber", commission: 15, status: "on_duty", baseEarnings: 290 },
      { id: "s5", nameKey: "demo.staff.sabbir", roleKey: "role.stylist", commission: 12, status: "on_duty", baseEarnings: 268 },
      { id: "s6", nameKey: "demo.staff.nayeem", roleKey: "role.assistant", commission: 8, status: "on_duty", baseEarnings: 0 },
      { id: "s7", nameKey: "demo.staff.fahim", roleKey: "role.barber", commission: 15, status: "off_duty", baseEarnings: 0 },
      { id: "s8", nameKey: "demo.staff.shuvo", roleKey: "role.assistant", commission: 8, status: "off_duty", baseEarnings: 0 }
    ],

    customers: [
      { id: 1, nameKey: "demo.customers.rahim", phone: "01712001122", visits: 12, spend: 4850, lastTs: at(18, 5) },
      { id: 2, nameKey: "demo.customers.sakib", phone: "01819002233", visits: 7, spend: 3200, lastTs: at(18, 10) },
      { id: 3, nameKey: "demo.customers.mahmud", phone: "01917003344", visits: 4, spend: 2100, lastTs: at(18, 14) },
      { id: 4, nameKey: "demo.customers.arif", phone: "01618004455", visits: 16, spend: 7900, lastTs: at(17, 0, -1) },
      { id: 5, nameKey: "demo.customers.tanvir", phone: "01319005566", visits: 3, spend: 1250, lastTs: new Date(2026, 10, 28) }
    ],

    queue: [
      { id: 101, token: 101, customerId: 1, serviceId: 1, staffId: "s1", arrival: at(18, 5), status: "waiting" },
      { id: 102, token: 102, customerId: 2, serviceId: 3, staffId: "s2", arrival: at(18, 10), status: "in_service" },
      { id: 103, token: 103, customerId: 3, serviceId: 5, staffId: "s3", arrival: at(18, 14), status: "waiting" }
    ],

    bookings: [
      { id: 1, customerId: 4, serviceId: 3, staffId: "s1", time: at(19, 0), status: "booked" },
      { id: 2, customerId: 5, serviceId: 1, staffId: "s4", time: at(19, 30), status: "booked" },
      { id: 3, customerId: 1, serviceId: 2, staffId: "s2", time: at(20, 0), status: "booked" }
    ],

    products: [
      { id: 1, nameKey: "demo.products.waxMatte", catKey: "cat.styling", stock: 4, minimum: 8 },
      { id: 2, nameKey: "demo.products.beardOil", catKey: "cat.grooming", stock: 14, minimum: 5 },
      { id: 3, nameKey: "demo.products.facialKit", catKey: "cat.skincare", stock: 3, minimum: 6 },
      { id: 4, nameKey: "demo.products.shampoo", catKey: "cat.haircare", stock: 18, minimum: 6 },
      { id: 5, nameKey: "demo.products.serum", catKey: "cat.haircare", stock: 7, minimum: 5 }
    ],

    /* Seed invoices: five with dues (total 3,400) + one fully paid. Their payments are already inside baseChannels. */
    invoices: [
      { id: 1037, customerId: 4, total: 1200, paid: 400, due: 800, method: "cash", serviceIds: [3, 5], staffId: "s1", ts: at(11, 0), seed: true },
      { id: 1038, customerId: 5, total: 900, paid: 300, due: 600, method: "bkash", serviceIds: [7], staffId: "s2", ts: at(12, 0), seed: true },
      { id: 1039, customerId: 2, total: 1000, paid: 300, due: 700, method: "cash", serviceIds: [3, 8], staffId: "s4", ts: at(13, 0), seed: true },
      { id: 1040, customerId: 3, total: 1500, paid: 600, due: 900, method: "nagad", serviceIds: [5, 7], staffId: "s3", ts: at(14, 0), seed: true },
      { id: 1041, customerId: 1, total: 700, paid: 300, due: 400, method: "card", serviceIds: [1, 2], staffId: "s1", ts: at(15, 0), seed: true },
      { id: 1042, customerId: 1, total: 500, paid: 500, due: 0, method: "cash", serviceIds: [3], staffId: "s1", ts: at(17, 40), seed: true }
    ],

    baseChannels: { cash: 6200, bkash: 4150, nagad: 1500, card: 1000 },
    payments: [],          // payments taken during this session: {amount, method}
    baseClients: 28,

    activity: [
      { icon: "✓", key: "activity.billDone", params: { id: { ref: 1042 }, name: { k: "demo.customers.rahim" }, amount: 500 }, ago: 12 },
      { icon: "＋", key: "activity.walkinAdded", params: { name: { k: "demo.customers.mahmud" }, service: { k: "demo.services.charcoalFacial" } }, ago: 18 },
      { icon: "৳", key: "activity.paymentReceived", params: { method: { k: "pay.bkash" }, amount: 1200 }, ago: 32 },
      { icon: "♟", key: "activity.commissionUpdated", params: { name: { k: "demo.staff.kamal" } }, ago: 60 }
    ]
  };
}
