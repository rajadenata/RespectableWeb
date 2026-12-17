import { describe, expect, it } from "vitest";
import { slugify, uniqueSlug } from "./slug";

describe("slug helpers", () => {
  it("menormalkan huruf beraksen dan spasi", () => {
    expect(slugify("Héllo World!")).toBe("hello-world");
    expect(slugify("  --A  B-- ")).toBe("a-b");
  });

  it("membatasi panjang slug", () => {
    expect(slugify("a".repeat(300))).toHaveLength(140);
  });

  it("menambahkan akhiran unik saat bentrok", () => {
    expect(uniqueSlug("Hello", [])).toBe("hello");
    expect(uniqueSlug("Hello", ["hello"])).toBe("hello-2");
    expect(uniqueSlug("Hello", ["hello", "hello-2"])).toBe("hello-3");
  });

  it("memakai fallback saat judul tidak menghasilkan slug", () => {
    expect(uniqueSlug("!!!", [])).toBe("item");
  });
});
