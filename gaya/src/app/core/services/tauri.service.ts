import { Injectable } from "@angular/core";
import { environment } from "../../environments/environment";

@Injectable({ providedIn: "root" })
export class TauriService {
  // Wrapper simple autour de @tauri-apps/api pour centraliser les appels
  async invoke<T>(cmd: string, payload?: any): Promise<T> {
    // Avoid importing @tauri-apps/api during web builds — Vite attempts to resolve static imports.
    if (environment.platform !== 'desktop') {
      return Promise.reject(new Error('Tauri API not available in web environment'));
    }

    // Dynamic import with Vite ignore to prevent pre-resolution in dev server
    const moduleName = "@tauri-apps/api/tauri";
    // @ts-ignore
    const mod: any = await import(/* @vite-ignore */ moduleName);
    const invoke = mod.invoke as any;
    return (invoke(cmd, payload) as Promise<T>);
  }

  // TODO: add event listeners (listen/remove) helpers
}
