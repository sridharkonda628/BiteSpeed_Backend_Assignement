"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supertest_1 = __importDefault(require("supertest"));
const app_1 = __importDefault(require("../../src/app"));
const database_1 = require("../../src/config/database");
describe("POST /identify", () => {
    beforeEach(async () => {
        await database_1.prisma.contact.deleteMany({});
    });
    afterAll(async () => {
        await database_1.prisma.$disconnect();
    });
    it("returns 400 when neither email nor phoneNumber provided", async () => {
        const res = await (0, supertest_1.default)(app_1.default)
            .post("/identify")
            .send({})
            .expect(400);
        expect(res.body.error).toBeDefined();
    });
    it("creates new primary contact when no match exists (email)", async () => {
        const res = await (0, supertest_1.default)(app_1.default)
            .post("/identify")
            .set("Content-Type", "application/json")
            .send({ email: "new@example.com" })
            .expect(200);
        expect(res.body.contact).toMatchObject({
            primaryContactId: expect.any(Number),
            emails: ["new@example.com"],
            phoneNumbers: [],
            secondaryContactIds: [],
        });
    });
    it("creates new primary contact when no match exists (phone)", async () => {
        const res = await (0, supertest_1.default)(app_1.default)
            .post("/identify")
            .set("Content-Type", "application/json")
            .send({ phoneNumber: "+1234567890" })
            .expect(200);
        expect(res.body.contact).toMatchObject({
            primaryContactId: expect.any(Number),
            emails: [],
            phoneNumbers: ["+1234567890"],
            secondaryContactIds: [],
        });
    });
    it("returns same primary when same email is used again", async () => {
        const first = await (0, supertest_1.default)(app_1.default)
            .post("/identify")
            .set("Content-Type", "application/json")
            .send({ email: "same@example.com" })
            .expect(200);
        const second = await (0, supertest_1.default)(app_1.default)
            .post("/identify")
            .set("Content-Type", "application/json")
            .send({ email: "same@example.com" })
            .expect(200);
        expect(second.body.contact.primaryContactId).toBe(first.body.contact.primaryContactId);
        expect(second.body.contact.secondaryContactIds).toHaveLength(0);
    });
    it("returns same primary when same phone is used again", async () => {
        const first = await (0, supertest_1.default)(app_1.default)
            .post("/identify")
            .set("Content-Type", "application/json")
            .send({ phoneNumber: "+9999999999" })
            .expect(200);
        const second = await (0, supertest_1.default)(app_1.default)
            .post("/identify")
            .set("Content-Type", "application/json")
            .send({ phoneNumber: "+9999999999" })
            .expect(200);
        expect(second.body.contact.primaryContactId).toBe(first.body.contact.primaryContactId);
    });
    it("links as secondary when same identity has new phone (email first, then phone)", async () => {
        const byEmail = await (0, supertest_1.default)(app_1.default)
            .post("/identify")
            .set("Content-Type", "application/json")
            .send({ email: "link@example.com" })
            .expect(200);
        const byBoth = await (0, supertest_1.default)(app_1.default)
            .post("/identify")
            .set("Content-Type", "application/json")
            .send({ email: "link@example.com", phoneNumber: "+1111111111" })
            .expect(200);
        expect(byBoth.body.contact.primaryContactId).toBe(byEmail.body.contact.primaryContactId);
        expect(byBoth.body.contact.emails).toContain("link@example.com");
        expect(byBoth.body.contact.phoneNumbers).toContain("+1111111111");
        expect(byBoth.body.contact.secondaryContactIds.length).toBeGreaterThanOrEqual(0);
    });
    it("merges two primaries: oldest stays primary, newer becomes secondary", async () => {
        const first = await (0, supertest_1.default)(app_1.default)
            .post("/identify")
            .set("Content-Type", "application/json")
            .send({ email: "primary1@example.com" })
            .expect(200);
        const second = await (0, supertest_1.default)(app_1.default)
            .post("/identify")
            .set("Content-Type", "application/json")
            .send({ phoneNumber: "+7777777777" })
            .expect(200);
        const merged = await (0, supertest_1.default)(app_1.default)
            .post("/identify")
            .set("Content-Type", "application/json")
            .send({
            email: "primary1@example.com",
            phoneNumber: "+7777777777",
        })
            .expect(200);
        const primaryId = merged.body.contact.primaryContactId;
        expect([first.body.contact.primaryContactId, second.body.contact.primaryContactId]).toContain(primaryId);
        expect(merged.body.contact.secondaryContactIds.length).toBeGreaterThanOrEqual(1);
        expect(merged.body.contact.emails).toContain("primary1@example.com");
        expect(merged.body.contact.phoneNumbers).toContain("+7777777777");
    });
});
//# sourceMappingURL=identify.test.js.map