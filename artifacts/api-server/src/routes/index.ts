import { Router, type IRouter } from "express";
import healthRouter from "./health";
import charactersRouter from "./characters";
import conversationsRouter from "./conversations";
import messagesRouter from "./messages";
import memoriesRouter from "./memories";
import personaRouter from "./persona";

const router: IRouter = Router();

router.use(healthRouter);
router.use(charactersRouter);
router.use(conversationsRouter);
router.use(messagesRouter);
router.use(memoriesRouter);
router.use(personaRouter);

export default router;
