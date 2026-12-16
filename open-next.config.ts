import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Todas as páginas dependem do usuário logado, então não há cache incremental (ISR) a guardar.
export default defineCloudflareConfig({});
