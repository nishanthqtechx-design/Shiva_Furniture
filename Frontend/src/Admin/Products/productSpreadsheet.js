const productColumns = [
    { header: "SKU", key: "product_code", width: 20 },
    { header: "Product Name", key: "name", width: 32 },
    { header: "Category", key: "category", width: 24 },
    { header: "Subcategory", key: "subcategory", width: 22 },
    { header: "Brand", key: "brand", width: 20 },
    { header: "Model Number", key: "model_number", width: 20 },
    { header: "Description", key: "description", width: 40 },
    { header: "MRP", key: "mrp", width: 14 },
    { header: "Teak Wood MRP", key: "teak_wood_mrp", width: 18 },
    { header: "Normal Wood MRP", key: "normal_wood_mrp", width: 20 },
    { header: "Offer Type", key: "offer_type", width: 18 },
    { header: "Offer", key: "offer", width: 12 },
    { header: "Offer Price", key: "offer_price", width: 16 },
    { header: "Selling Price", key: "selling_price", width: 16 },
    { header: "Stock", key: "total_stock", width: 12 },
    { header: "Rating", key: "rating", width: 12 },
    { header: "Status", key: "status", width: 14 },
    { header: "Product Type", key: "product_type", width: 18 },
    { header: "Material Type", key: "material_type", width: 18 },
    { header: "Wood Type", key: "wood_type", width: 18 },
    { header: "Colour", key: "colour", width: 16 },
    { header: "Finish Type", key: "finish_type", width: 18 },
    { header: "Height", key: "height", width: 12 },
    { header: "Width", key: "width", width: 12 },
    { header: "Depth", key: "depth", width: 12 },
    { header: "Weight", key: "weight", width: 12 },
    { header: "Seating Capacity", key: "seating_capacity", width: 18 },
    { header: "Doors", key: "doors", width: 12 },
    { header: "Drawers", key: "drawers", width: 12 },
    { header: "Mattress Size", key: "mattress_size", width: 18 },
    { header: "Warranty Period", key: "warranty_period", width: 18 },
    { header: "Country of Origin", key: "country_of_origin", width: 20 },
    { header: "Offer Price Mode", key: "offer_price_mode", width: 18 },
    { header: "Selling Price Mode", key: "selling_price_mode", width: 20 },
    { header: "Featured", key: "featured", width: 12 },
    { header: "Trending Product", key: "trending_product", width: 18 },
    { header: "Offer Product", key: "offer_product", width: 14 },
    { header: "Tags", key: "tags", width: 24 },
    { header: "Package Length", key: "package_length", width: 16 },
    { header: "Package Width", key: "package_width", width: 16 },
    { header: "Package Height", key: "package_height", width: 16 },
    { header: "Delivery Available", key: "delivery_available", width: 18 },
    { header: "Delivery Charges", key: "delivery_charges", width: 18 },
    { header: "Free Delivery", key: "free_delivery", width: 14 },
    { header: "Estimated Delivery Days", key: "estimated_delivery_days", width: 24 },
    { header: "Assembly Required", key: "assembly_required", width: 18 },
    { header: "Installation Available", key: "installation_available", width: 22 },
    { header: "Return Policy", key: "return_policy", width: 28 },
    { header: "Video URL", key: "video_url", width: 40 },
    { header: "Customization Enabled", key: "customization_enabled", width: 22 },
    { header: "Customization Title", key: "customization_title", width: 24 },
    { header: "Customization Description", key: "customization_description", width: 40 },
    { header: "Image URL", key: "image", width: 40 },
    { header: "Images JSON", key: "images", width: 40 },
    { header: "Image Roles JSON", key: "image_roles", width: 40 },
    { header: "Main Image Index", key: "main_image_index", width: 18 },
    { header: "Variants JSON", key: "variants", width: 48 },
    { header: "Specifications JSON", key: "specifications", width: 48 },
    { header: "Shipping JSON", key: "shipping", width: 48 },
    { header: "Customizations JSON", key: "customizations", width: 48 },
];

const columnAliases = {
    product_code: ["sku", "productsku", "productcode", "code"],
    name: ["name", "productname"],
    category: ["category", "productcategory"],
    subcategory: ["subcategory", "productsubcategory"],
    mrp: ["mrp", "maximumretailprice"],
    teak_wood_mrp: ["teakmrp", "teakwoodprice"],
    normal_wood_mrp: ["normalmrp", "normalwoodprice"],
    offer_type: ["offertype", "discounttype"],
    offer: ["offer", "discount"],
    offer_price: ["offerprice", "discountprice"],
    selling_price: ["sellingprice", "price"],
    total_stock: ["stock", "totalstock", "availablestock", "quantity"],
    rating: ["rating"],
    status: ["status"],
    product_type: ["producttype"],
    image: ["image", "imageurl"],
    images: ["images", "imagesjson", "imageurls", "imageurlsjson"],
    image_roles: ["imageroles", "imagerolesjson"],
    variants: ["variants", "variantsjson"],
    specifications: ["specifications", "specificationsjson"],
    shipping: ["shipping", "shippingjson"],
    customizations: ["customizations", "customizationsjson"],
};

const textFields = [
    "product_code", "name", "category", "subcategory", "brand", "model_number",
    "description", "status", "product_type", "material_type", "wood_type", "colour",
    "finish_type", "height", "width", "depth", "weight", "seating_capacity", "doors",
    "drawers", "mattress_size", "warranty_period", "country_of_origin", "tags", "image",
    "offer_price_mode", "selling_price_mode", "package_length", "package_width",
    "package_height", "delivery_charges", "estimated_delivery_days", "return_policy",
    "video_url", "customization_title", "customization_description",
];

const booleanFields = [
    "featured", "trending_product", "offer_product", "delivery_available", "free_delivery",
    "assembly_required", "installation_available", "customization_enabled",
];

const jsonFields = [
    { key: "images", type: "array" },
    { key: "image_roles", type: "array" },
    { key: "variants", type: "array" },
    { key: "specifications", type: "object" },
    { key: "shipping", type: "object" },
    { key: "customizations", type: "array" },
];

const normalizeHeader = (value) => String(value ?? "")
    .replace(/^\uFEFF/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const headerToField = new Map();
for (const column of productColumns) {
    headerToField.set(normalizeHeader(column.header), column.key);
    headerToField.set(normalizeHeader(column.key), column.key);
    for (const alias of columnAliases[column.key] || []) {
        headerToField.set(normalizeHeader(alias), column.key);
    }
}

function cellToText(value) {
    if (value == null) return "";
    if (value instanceof Date) return value.toISOString();
    if (typeof value === "object") {
        if (Array.isArray(value.richText)) return value.richText.map((part) => part.text || "").join("");
        if (Object.prototype.hasOwnProperty.call(value, "result")) return cellToText(value.result);
        if (Object.prototype.hasOwnProperty.call(value, "text")) return String(value.text ?? "");
        return JSON.stringify(value);
    }
    return String(value).trim();
}

function parseCsv(text) {
    const rows = [];
    let row = [];
    let field = "";
    let quoted = false;

    for (let index = 0; index < text.length; index += 1) {
        const character = text[index];
        if (quoted) {
            if (character === '"' && text[index + 1] === '"') {
                field += '"';
                index += 1;
            } else if (character === '"') {
                quoted = false;
            } else {
                field += character;
            }
        } else if (character === '"' && field.length === 0) {
            quoted = true;
        } else if (character === ",") {
            row.push(field);
            field = "";
        } else if (character === "\n" || character === "\r") {
            if (character === "\r" && text[index + 1] === "\n") index += 1;
            row.push(field);
            rows.push(row);
            row = [];
            field = "";
        } else {
            field += character;
        }
    }

    if (quoted) throw new Error("The CSV file contains an unclosed quoted value.");
    if (field.length > 0 || row.length > 0) {
        row.push(field);
        rows.push(row);
    }
    return rows;
}

function createRawRows(headers, matrixRows) {
    const fields = headers.map((header) => headerToField.get(normalizeHeader(header)) || "");
    const requiredFields = ["name", "category"];
    const missingFields = requiredFields.filter((field) => !fields.includes(field));
    if (missingFields.length) {
        const labels = { name: "Product Name", category: "Category", mrp: "MRP" };
        throw new Error(`Missing required columns: ${missingFields.map((field) => labels[field]).join(", ")}.`);
    }
    const hasWoodPriceColumn = fields.includes("teak_wood_mrp") || fields.includes("normal_wood_mrp");
    if (!fields.includes("mrp") && !hasWoodPriceColumn) {
        throw new Error("Include an MRP column or at least one wood MRP column.");
    }

    return matrixRows
        .map((cells, index) => {
            const values = {};
            fields.forEach((field, columnIndex) => {
                if (field) values[field] = cellToText(cells[columnIndex]);
            });
            return { rowNumber: index + 2, values };
        })
        .filter(({ values }) => Object.values(values).some((value) => value !== ""));
}

function parseBoolean(value, field, errors) {
    if (value === "") return undefined;
    const normalized = value.toLowerCase();
    if (["true", "yes", "1"].includes(normalized)) return true;
    if (["false", "no", "0"].includes(normalized)) return false;
    errors.push(`${field} must be true/false, yes/no, or 1/0.`);
    return undefined;
}

function parseJson(value, field, type, errors) {
    if (!value) return undefined;
    let parsed;
    try {
        parsed = JSON.parse(value);
    } catch {
        if (field === "images") return [value];
        errors.push(`${field} must contain valid JSON.`);
        return undefined;
    }
    if (type === "array" && !Array.isArray(parsed)) {
        errors.push(`${field} must be a JSON array.`);
        return undefined;
    }
    if (type === "object" && (!parsed || typeof parsed !== "object" || Array.isArray(parsed))) {
        errors.push(`${field} must be a JSON object.`);
        return undefined;
    }
    return parsed;
}

function validateRows(rawRows) {
    const seenSkus = new Set();
    return rawRows.map(({ rowNumber, values }) => {
        const errors = [];
        const getText = (field) => String(values[field] ?? "").trim();
        const productCode = getText("product_code");
        const name = getText("name");
        const category = getText("category");

        if (!name) errors.push("Product Name is required.");
        if (name.length > 191) errors.push("Product Name must be 191 characters or fewer.");
        if (!category) errors.push("Category is required.");
        if (category.length > 191) errors.push("Category must be 191 characters or fewer.");
        if (productCode.length > 128) errors.push("SKU must be 128 characters or fewer.");
        if (productCode) {
            const normalizedSku = productCode.toLowerCase();
            if (seenSkus.has(normalizedSku)) errors.push("SKU is duplicated in this file.");
            seenSkus.add(normalizedSku);
        }

        const readNumber = (field, label, fallback, { required = false, integer = false } = {}) => {
            const rawValue = getText(field);
            if (!rawValue) {
                if (required) errors.push(`${label} is required.`);
                return fallback;
            }
            const number = Number(rawValue);
            if (!Number.isFinite(number)) {
                errors.push(`${label} must be a valid number.`);
                return fallback;
            }
            if (integer && !Number.isInteger(number)) {
                errors.push(`${label} must be a whole number.`);
                return fallback;
            }
            return number;
        };

        const woodPrices = [
            { material: "Teak Wood", field: "teak_wood_mrp", label: "Teak Wood MRP" },
            { material: "Normal Wood", field: "normal_wood_mrp", label: "Normal Wood MRP" },
        ].map((option) => ({
            ...option,
            value: getText(option.field) ? readNumber(option.field, option.label, 0) : null,
        }));
        for (const option of woodPrices) {
            if (option.value !== null && option.value <= 0) {
                errors.push(`${option.label} must be greater than zero when provided.`);
            }
        }
        const validWoodPrices = woodPrices.filter((option) => option.value !== null && option.value > 0);
        const defaultMrp = validWoodPrices.length
            ? Math.min(...validWoodPrices.map((option) => option.value))
            : 0;
        const mrp = readNumber("mrp", "MRP", defaultMrp, { required: validWoodPrices.length === 0 });
        if (mrp <= 0) errors.push("MRP must be greater than zero.");

        const offerTypeInput = getText("offer_type");
        const offerType = offerTypeInput
            ? ["percentage", "fixed amount"].find((value) => value === offerTypeInput.toLowerCase())
            : "percentage";
        if (offerTypeInput && !offerType) errors.push("Offer Type must be Percentage or Fixed Amount.");
        const normalizedOfferType = offerType === "fixed amount" ? "Fixed Amount" : "Percentage";
        const offer = readNumber("offer", "Offer", 0);
        if (offer < 0 || (normalizedOfferType === "Percentage" && offer > 100)) {
            errors.push("Offer must be zero or greater; percentage offers cannot exceed 100.");
        }
        const calculatedPrice = Math.max(
            0,
            normalizedOfferType === "Percentage" ? mrp * (1 - offer / 100) : mrp - offer,
        );
        const offerPrice = readNumber("offer_price", "Offer Price", calculatedPrice);
        const sellingPrice = readNumber("selling_price", "Selling Price", offerPrice);
        if (offerPrice < 0 || offerPrice > mrp) errors.push("Offer Price must be between zero and MRP.");
        if (sellingPrice < 0 || sellingPrice > mrp) errors.push("Selling Price must be between zero and MRP.");

        const stock = readNumber("total_stock", "Stock", 0, { integer: true });
        if (stock < 0) errors.push("Stock cannot be negative.");
        const rating = readNumber("rating", "Rating", 5);
        if (rating < 1 || rating > 5) errors.push("Rating must be between 1 and 5.");

        const statusInput = getText("status");
        const status = statusInput
            ? ["active", "inactive", "draft"].find((value) => value === statusInput.toLowerCase())
            : "active";
        if (statusInput && !status) errors.push("Status must be Active, Inactive, or Draft.");
        const normalizedStatus = status ? status[0].toUpperCase() + status.slice(1) : "Active";

        const productType = getText("product_type") || "Standard";
        if (productType.toLowerCase() === "combo product") {
            errors.push("Import combo products from Combo Management.");
        }

        const payload = {
            product_code: productCode,
            name,
            category,
            mrp,
            offer_type: normalizedOfferType,
            offer,
            offer_price: offerPrice,
            selling_price: sellingPrice,
            total_stock: stock,
            rating,
            status: normalizedStatus,
            product_type: productType,
        };
        const mainImageIndex = getText("main_image_index");
        if (mainImageIndex) {
            const parsedIndex = readNumber("main_image_index", "Main Image Index", 0, { integer: true });
            if (parsedIndex < 0) errors.push("Main Image Index cannot be negative.");
            else payload.main_image_index = parsedIndex;
        }

        for (const field of textFields) {
            if (["product_code", "name", "category", "status", "product_type"].includes(field)) continue;
            const value = getText(field);
            if (value) payload[field] = value;
        }

        for (const field of booleanFields) {
            const value = parseBoolean(getText(field), field.replace(/_/g, " "), errors);
            if (value !== undefined) payload[field] = value;
        }

        for (const field of jsonFields) {
            const value = parseJson(getText(field.key), field.key.replace(/_/g, " "), field.type, errors);
            if (value !== undefined) payload[field.key] = value;
        }

        if (validWoodPrices.length) {
            const variants = Array.isArray(payload.variants) ? [...payload.variants] : [];
            for (const option of validWoodPrices) {
                const existingIndex = variants.findIndex((variant) =>
                    String(variant?.material || "").trim().toLowerCase() === option.material.toLowerCase(),
                );
                const sellingPrice = Math.max(
                    0,
                    normalizedOfferType === "Percentage"
                        ? option.value * (1 - offer / 100)
                        : option.value - offer,
                );
                const woodVariant = {
                    ...(existingIndex >= 0 ? variants[existingIndex] : {}),
                    material: option.material,
                    mrp: option.value,
                    offer_type: normalizedOfferType,
                    offer,
                    selling_price: sellingPrice,
                    stock: existingIndex >= 0
                        ? variants[existingIndex].stock ?? stock
                        : stock,
                };
                if (existingIndex >= 0) variants[existingIndex] = woodVariant;
                else variants.push(woodVariant);
            }
            payload.variants = variants;
        }

        if (payload.image && !payload.images) payload.images = [payload.image];
        if (Array.isArray(payload.images) && payload.images.length && !payload.image) {
            payload.image = payload.images[0];
        }

        return {
            rowNumber,
            productCode,
            name,
            category,
            mrp,
            payload,
            errors,
        };
    });
}

export async function parseProductImportFile(file) {
    const extension = file.name.split(".").pop()?.toLowerCase();
    let headers;
    let matrixRows;

    if (extension === "csv") {
        const [headerRow, ...rows] = parseCsv(await file.text());
        headers = headerRow || [];
        matrixRows = rows;
    } else if (extension === "xlsx") {
        const { default: ExcelJS } = await import("exceljs");
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.load(await file.arrayBuffer());
        const worksheet = workbook.worksheets[0];
        if (!worksheet) throw new Error("The workbook has no worksheet.");
        const headerRow = worksheet.getRow(1);
        headers = Array.from({ length: headerRow.cellCount }, (_, index) => cellToText(headerRow.getCell(index + 1).value));
        matrixRows = [];
        for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber += 1) {
            const row = worksheet.getRow(rowNumber);
            matrixRows.push(Array.from({ length: headers.length }, (_, index) => row.getCell(index + 1).value));
        }
    } else {
        throw new Error("Choose an .xlsx or .csv product file.");
    }

    const rows = validateRows(createRawRows(headers, matrixRows));
    if (!rows.length) throw new Error("No product rows were found in this file.");
    return rows;
}

function exportValue(product, key) {
    if (key === "total_stock") return product.available_stock ?? product.total_stock ?? product.stock ?? "";
    if (key === "teak_wood_mrp" || key === "normal_wood_mrp") {
        const material = key === "teak_wood_mrp" ? "Teak Wood" : "Normal Wood";
        const variant = (Array.isArray(product.variants) ? product.variants : []).find(
            (item) => String(item?.material || "").trim().toLowerCase() === material.toLowerCase(),
        );
        return variant?.mrp ?? "";
    }
    if (key === "image") {
        return product.image
            || (Array.isArray(product.images) ? product.images[0] : "")
            || "";
    }
    const value = product[key];
    if (value == null) return "";
    if (Array.isArray(value) || (typeof value === "object" && value !== null)) return JSON.stringify(value);
    return value;
}

function styleHeader(worksheet, columnCount) {
    const header = worksheet.getRow(1);
    header.height = 24;
    header.font = { bold: true, color: { argb: "FFFFFFFF" } };
    header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF17433F" } };
    header.alignment = { vertical: "middle" };
    worksheet.views = [{ state: "frozen", ySplit: 1 }];
    worksheet.autoFilter = {
        from: { row: 1, column: 1 },
        to: { row: 1, column: columnCount },
    };
}

export async function createProductExportBlob(products, format) {
    const { default: ExcelJS } = await import("exceljs");
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Products");
    worksheet.columns = productColumns;
    const rows = products.map((product) => Object.fromEntries(
        productColumns.map(({ key }) => [key, exportValue(product, key)]),
    ));
    if (format === "csv") {
        for (const row of rows) {
            for (const [key, value] of Object.entries(row)) {
                if (typeof value === "string" && /^[=+\-@]/.test(value)) row[key] = `'${value}`;
            }
        }
    }
    worksheet.addRows(rows);
    styleHeader(worksheet, productColumns.length);
    const buffer = format === "csv"
        ? await workbook.csv.writeBuffer()
        : await workbook.xlsx.writeBuffer();
    const mimeType = format === "csv"
        ? "text/csv;charset=utf-8"
        : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    return new Blob([buffer], { type: mimeType });
}

export async function createProductTemplateBlob() {
    const { default: ExcelJS } = await import("exceljs");
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Products");
    worksheet.columns = productColumns;
    styleHeader(worksheet, productColumns.length);

    const instructions = workbook.addWorksheet("Instructions");
    instructions.columns = [
        { header: "Field", key: "field", width: 24 },
        { header: "Instructions", key: "instructions", width: 88 },
    ];
    instructions.addRows([
        { field: "Required columns", instructions: "Product Name and Category are required. Enter MRP, or enter at least one wood MRP. SKU is optional but must be unique when provided." },
        { field: "Wood pricing", instructions: "Teak Wood MRP and Normal Wood MRP are optional and can be entered independently. Each entered price creates a selectable material variant. If MRP is blank, the lowest entered wood MRP is used as the default." },
        { field: "Defaults", instructions: "Offer Type: Percentage; Offer: 0; Stock: 0; Rating: 5; Status: Active; Product Type: Standard." },
        { field: "Allowed values", instructions: "Offer Type: Percentage or Fixed Amount. Status: Active, Inactive, or Draft. Combo products must be imported from Combo Management." },
        { field: "Images", instructions: "Image URL may be one existing image URL/path. For multiple images, use Images JSON, for example [\"/uploads/products/item.jpg\"]. This import does not upload image files." },
        { field: "Structured fields", instructions: "Variants, Specifications, Shipping, and Customizations columns must contain valid JSON arrays or objects as appropriate." },
        { field: "Import behavior", instructions: "Import creates new products using the existing product API. It does not update existing products; duplicate SKUs are rejected." },
    ]);
    instructions.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    instructions.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF17433F" } };
    instructions.views = [{ state: "frozen", ySplit: 1 }];
    return new Blob([await workbook.xlsx.writeBuffer()], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
}
