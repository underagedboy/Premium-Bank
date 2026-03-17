import { Router, type IRouter } from "express";
import healthRouter from "./health";
import accountsRouter from "./accounts";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/accounts", accountsRouter);

export default router;
