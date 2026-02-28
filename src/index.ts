import app from "./app";

const PORT = process.env.PORT ?? 3000;

app.listen(PORT, () => {
  // Server startup log is acceptable; avoid logging in request handlers
  process.stdout.write(`Server running on port ${PORT}\n`);
});
