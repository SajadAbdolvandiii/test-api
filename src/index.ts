import express from "express";
import cors from "cors";
import healthRouter from "./routes/health";
import echoRouter from "./routes/echo";
import timeRouter from "./routes/time";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler";

const app = express();
const port = parseInt(process.env.PORT ?? "3000", 10);

app.use(cors());
app.use(express.json());

app.use(healthRouter);
app.use(echoRouter);
app.use(timeRouter);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});

export default app;
