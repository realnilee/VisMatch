import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
db.user.update({ where: { email: "admin@vismatch.ru" }, data: { role: "ADMIN" } })
  .then((u) => console.log("ADMIN role set for", u.email))
  .catch(console.error)
  .finally(() => db.$disconnect());
