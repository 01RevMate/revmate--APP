import { expect, test } from "bun:test";
import { canEditPost, POST_EDIT_WINDOW_MS } from "../src/lib/posts";
import { MAX_IMAGE_BYTES, MAX_POST_IMAGE_BYTES, validateImageFile } from "../src/lib/uploads";

const author = "11111111-1111-1111-1111-111111111111";
const createdAt = "2026-12-15T12:00:00.000Z";
const createdMs = Date.parse(createdAt);

test("every photo upload accepts normal phone photos, up to 50 MB", () => {
  expect(MAX_IMAGE_BYTES).toBe(50 * 1024 * 1024);
  expect(MAX_POST_IMAGE_BYTES).toBe(50 * 1024 * 1024);
  const file = { name: "car.jpg", type: "image/jpeg", size: 12 * 1024 * 1024 } as File;
  expect(validateImageFile(file)).toBeNull();
  expect(validateImageFile(file, MAX_POST_IMAGE_BYTES)).toBeNull();
});

test("photos over 50 MB are rejected everywhere", () => {
  const file = { name: "huge.jpg", type: "image/jpeg", size: MAX_IMAGE_BYTES + 1 } as File;
  expect(validateImageFile(file)).toContain("over 50MB");
});

test("post photos over 50 MB are still rejected", () => {
  const file = { name: "huge.jpg", type: "image/jpeg", size: MAX_POST_IMAGE_BYTES + 1 } as File;
  expect(validateImageFile(file, MAX_POST_IMAGE_BYTES)).toContain("over 50MB");
});

test("the author can edit their own post inside the 24-hour window", () => {
  expect(
    canEditPost(
      { user_id: author, created_at: createdAt },
      author,
      createdMs + POST_EDIT_WINDOW_MS - 1,
    ),
  ).toBe(true);
});

test("editing closes at exactly 24 hours", () => {
  expect(
    canEditPost(
      { user_id: author, created_at: createdAt },
      author,
      createdMs + POST_EDIT_WINDOW_MS,
    ),
  ).toBe(false);
});

test("another member cannot edit the post", () => {
  expect(
    canEditPost(
      { user_id: author, created_at: createdAt },
      "22222222-2222-2222-2222-222222222222",
      createdMs + 1000,
    ),
  ).toBe(false);
  expect(canEditPost({ user_id: author, created_at: createdAt }, undefined, createdMs + 1000)).toBe(
    false,
  );
});
