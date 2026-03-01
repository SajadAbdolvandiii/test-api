import { Router } from "express";

const router = Router();

router.post("/echo", (req, res) => {
  res.json(req.body ?? {});
});

export default router;
