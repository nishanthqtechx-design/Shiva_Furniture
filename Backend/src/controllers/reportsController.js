function readFilters(query) {
  const stringValue = (value) => typeof value === "string" ? value.trim() : "";
  return {
    period: stringValue(query.period) || "this-month",
    from: stringValue(query.from),
    to: stringValue(query.to),
  };
}

function createReportsController(reportsService) {
  
  const handlers = {};
  


  handlers.handler0 = async (request, response, next) => {
    try {
      return response.json(await reportsService.getOptions());
    } catch (error) {
      return next(error);
    }
  };



  handlers.handler1 = async (request, response, next) => {
    try {
      return response.json(await reportsService.getSummary(readFilters(request.query)));
    } catch (error) {
      if (error.status === 400) return response.status(400).json({ message: error.message });
      return next(error);
    }
  };



  handlers.handler2 = async (request, response, next) => {
    try {
      const report = await reportsService.getReport(request.params.type, readFilters(request.query));
      return response.json(report);
    } catch (error) {
      if (error.status === 400) return response.status(400).json({ message: error.message });
      return next(error);
    }
  };


  const writeRecord = (createRecord, responseStatus = 201) => async (request, response, next) => {
    try {
      const actor = request.auth?.user_id || null;
      const record = await createRecord(request.body, actor);
      return response.status(responseStatus).json({ record });
    } catch (error) {
      if (error.status) return response.status(error.status).json({ message: error.message });
      return next(error);
    }
  };


  handlers.handler3 = writeRecord((body) => reportsService.createSupplier(body));


  handlers.handler4 = writeRecord((body, actor) => reportsService.createPurchase(body, actor));


  handlers.handler5 = writeRecord((body) => reportsService.createPurchasePayment(body));


  handlers.handler6 = writeRecord((body, actor) => reportsService.createExpense(body, actor));


  handlers.handler7 = writeRecord((body, actor) => reportsService.createPurchaseReturn(body, actor));


  return handlers;

}

module.exports = { createReportsController };
