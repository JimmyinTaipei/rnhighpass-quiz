import { runScheduledBackup } from "./backup";

export default {
  async scheduled(controller: ScheduledController, env: Env, _ctx: ExecutionContext): Promise<void> {
    const scheduledTime = controller.scheduledTime || Date.now();
    await runScheduledBackup(env, scheduledTime);
  },
} satisfies ExportedHandler<Env>;
