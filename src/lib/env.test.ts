import { afterEach, describe, expect, it } from "vitest";
import { getAllowedEmails, isEmailAllowed } from "./env";

describe("isEmailAllowed", () => {
  const originalAllowed = process.env.ALLOWED_EMAILS;

  afterEach(() => {
    if (originalAllowed === undefined) {
      delete process.env.ALLOWED_EMAILS;
    } else {
      process.env.ALLOWED_EMAILS = originalAllowed;
    }
  });

  it("mengizinkan semua akun Google jika ALLOWED_EMAILS tidak diset atau kosong", () => {
    delete process.env.ALLOWED_EMAILS;
    expect(getAllowedEmails()).toEqual([]);
    expect(isEmailAllowed("siapasaja@gmail.com")).toBe(true);

    process.env.ALLOWED_EMAILS = "";
    expect(isEmailAllowed("lainnya@gmail.com")).toBe(true);

    process.env.ALLOWED_EMAILS = "   ,  ";
    expect(isEmailAllowed("pengguna@gmail.com")).toBe(true);
  });

  it("menolak email kosong atau null", () => {
    delete process.env.ALLOWED_EMAILS;
    expect(isEmailAllowed(null)).toBe(false);
    expect(isEmailAllowed(undefined)).toBe(false);
    expect(isEmailAllowed("")).toBe(false);
  });

  it("membatasi hanya ke email yang terdaftar jika ALLOWED_EMAILS diisi", () => {
    process.env.ALLOWED_EMAILS = "Admin@Gmail.com, kedua@example.com";
    expect(isEmailAllowed("admin@gmail.com")).toBe(true);
    expect(isEmailAllowed("  KEDUA@example.com ")).toBe(true);
    expect(isEmailAllowed("oranglain@gmail.com")).toBe(false);
  });
});
