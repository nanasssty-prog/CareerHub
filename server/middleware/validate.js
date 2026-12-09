const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateBody(rules) {
  return (req, res, next) => {
    const errors = [];
    const body = req.body || {};

    for (const [field, opts] of Object.entries(rules)) {
      const value = body[field];

      if (opts.required) {
        if (
          value === undefined ||
          value === null ||
          (typeof value === "string" && value.trim() === "")
        ) {
          errors.push(`Поле "${field}" обязательно для заполнения.`);
          continue;
        }
      }

      if (value === undefined || value === null || value === "") {
        continue;
      }

      if (opts.email && !EMAIL_REGEX.test(String(value).trim())) {
        errors.push(`Поле "${field}" должно содержать корректный email.`);
      }

      if (opts.minLength && String(value).trim().length < opts.minLength) {
        errors.push(
          `Поле "${field}" должно содержать не менее ${opts.minLength} символов.`,
        );
      }

      if (opts.maxLength && String(value).trim().length > opts.maxLength) {
        errors.push(
          `Поле "${field}" должно содержать не более ${opts.maxLength} символов.`,
        );
      }

      if (opts.enum && !opts.enum.includes(value)) {
        errors.push(
          `Поле "${field}" должно иметь одно из значений: ${opts.enum.join(", ")}.`,
        );
      }

      if (opts.number && Number.isNaN(Number(value))) {
        errors.push(`Поле "${field}" должно быть числом.`);
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({ error: errors[0], details: errors });
    }

    return next();
  };
}

module.exports = { validateBody };
