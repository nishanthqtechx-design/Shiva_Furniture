export const PASSWORD_REQUIREMENTS = [
  { label: "At least 8 characters", test: (value) => value.length >= 8 },
  { label: "One uppercase letter", test: (value) => /[A-Z]/.test(value) },
  { label: "One number", test: (value) => /\d/.test(value) },
  { label: "One special character", test: (value) => /[^A-Za-z0-9]/.test(value) },
  { label: "No more than 72 characters", test: (value) => value.length > 0 && value.length <= 72 },
];

export function getPasswordRequirementErrors(password) {
  const value = typeof password === "string" ? password : "";
  return PASSWORD_REQUIREMENTS
    .filter((requirement) => !requirement.test(value))
    .map((requirement) => requirement.label);
}
