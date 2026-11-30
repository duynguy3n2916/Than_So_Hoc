try {
  process.loadEnvFile(new URL("../.env", import.meta.url));
} catch {
  // Không có tệp .env: dùng biến môi trường của hệ thống.
}

const { createApp } = await import("./app.js");

const port = Number(process.env.PORT ?? "4000");
const configuredOrigin = process.env.FRONTEND_ORIGIN;
const app = await createApp(configuredOrigin ? configuredOrigin.split(",").map((origin) => origin.trim()).filter(Boolean) : undefined);

try {
  const address = await app.listen({ host: "127.0.0.1", port });
  console.log(`Bản Đồ Số API: ${address}`);
  console.log(process.env.OPENAI_API_KEY ? `Luận giải AI: bật (${process.env.OPENAI_MODEL || "gpt-5-mini"}${process.env.OPENAI_STREAM?.trim().toLowerCase() === "false" ? ", không stream" : ", stream"})` : "Luận giải AI: tắt (chưa có OPENAI_API_KEY)");
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => { void app.close(); });
}
