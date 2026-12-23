import test from "node:test";
import assert from "node:assert/strict";
import { getPasswordRequirementErrors } from "./passwordRequirements.js";

test("accepts a password that meets every requirement", () => {
  assert.deepEqual(getPasswordRequirementErrors("StrongPass1!"), []);
});

test("reports the specific password requirements that are missing", () => {
  assert.deepEqual(getPasswordRequirementErrors("lowercase1!"), ["One uppercase letter"]);
  assert.deepEqual(getPasswordRequirementErrors("NoDigits!"), ["One number"]);
  assert.deepEqual(getPasswordRequirementErrors("NoNumber123"), ["One special character"]);
  assert.deepEqual(getPasswordRequirementErrors("Short1!"), ["At least 8 characters"]);
  assert.deepEqual(getPasswordRequirementErrors("A".repeat(71) + "1!"), ["No more than 72 characters"]);
});

test("treats missing or non-string values as an empty password", () => {
  assert.deepEqual(getPasswordRequirementErrors(""), [
    "At least 8 characters",
    "One uppercase letter",
    "One number",
    "One special character",
    "No more than 72 characters",
  ]);
  assert.deepEqual(getPasswordRequirementErrors(null), getPasswordRequirementErrors(""));
});
