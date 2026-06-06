import dotenv from "dotenv";

dotenv.config({
  path: "server/.env",
  quiet: true
});

const { default: app } = await import("./app.js");
const port = Number(process.env.PORT || 3000);

app.listen(port, () => {
  console.log(`Deep Time API listening on http://localhost:${port}`);
});
