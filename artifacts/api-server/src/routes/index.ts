import { Router, type IRouter } from "express";
import healthRouter from "./health";
import assetsRouter from "./assets";
import eventsRouter from "./events";
import settingsRouter from "./settings";

const router: IRouter = Router();

router.use(healthRouter);
router.use(assetsRouter);
router.use(eventsRouter);
router.use(settingsRouter);

export default router;
