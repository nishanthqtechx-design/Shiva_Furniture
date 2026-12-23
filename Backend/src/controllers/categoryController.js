function badRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function normalizeStringArray(value, fieldName) {
  if (value === undefined || value === null) {
    return [];
  }
  if (!Array.isArray(value) || value.some((entry) => typeof entry !== "string")) {
    throw badRequest(`${fieldName} must be an array of strings.`);
  }
  return value.map((entry) => entry.trim()).filter(Boolean);
}

function normalizeCategory(body) {
  const catId = typeof body.catId === "string" ? body.catId.trim() : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const description = body.description == null
    ? ""
    : typeof body.description === "string"
      ? body.description.trim()
      : null;

  if (catId.length > 64) {
    throw badRequest("Category code must be 64 characters or fewer.");
  }
  if (!name || name.length > 191) {
    throw badRequest("Category name is required and must be 191 characters or fewer.");
  }
  if (description === null || description.length > 10000) {
    throw badRequest("Category description must be a string of 10,000 characters or fewer.");
  }

  return {
    catId,
    name,
    description,
    subcategory: normalizeStringArray(body.subcategory, "Subcategories"),
    images: normalizeStringArray(body.images, "Images"),
  };
}

function createCategoryController(categoryService) {
  
  const handlers = {};


  handlers.handler0 = async (request, response, next) => {
    try {
      return response.json(await categoryService.list());
    } catch (error) {
      return next(error);
    }
  };



  handlers.handler1 = async (request, response, next) => {
    try {
      const category = normalizeCategory(request.body || {});
      const created = await categoryService.create({
        ...category,
        userId: request.auth.user_id || null,
      });
      return response.status(201).json(created);
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return response.status(409).json({ message: "A category with this ID already exists." });
      }
      if (error.status === 400) {
        return response.status(400).json({ message: error.message });
      }
      return next(error);
    }
  };



  handlers.handler2 = async (request, response, next) => {
    try {
      const catId = request.params.catId.trim();
      const category = normalizeCategory(request.body || {});
      const updated = await categoryService.update(catId, category);
      if (!updated) {
        return response.status(404).json({ message: "Category was not found." });
      }
      return response.json({ message: "Category updated successfully." });
    } catch (error) {
      if (error.status === 400) {
        return response.status(400).json({ message: error.message });
      }
      return next(error);
    }
  };



  handlers.handler3 = async (request, response, next) => {
    try {
      const deleted = await categoryService.delete(request.params.catId.trim());
      if (!deleted) {
        return response.status(404).json({ message: "Category was not found." });
      }
      return response.json({ message: "Category deleted successfully." });
    } catch (error) {
      return next(error);
    }
  };

  handlers.handler4 = async (request, response, next) => {
    try {
      return response.json({ latestCode: await categoryService.generateCode() });
    } catch (error) {
      return next(error);
    }
  };

  return handlers;

}

module.exports = { createCategoryController };
