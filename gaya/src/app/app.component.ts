import { Component, Optional, OnInit } from "@angular/core";
import { TauriService } from "./core/services/tauri.service";
import { LayoutComponent } from "./shell/layout/layout.component";

@Component({
  selector: "app-root",
  standalone: true,
  imports: [LayoutComponent],
  templateUrl: "./app.component.html",
  styleUrls: ["./app.component.css"],
})
export class AppComponent implements OnInit {
  greetingMessage = "";

  constructor(@Optional() private tauri?: TauriService) {}

  ngOnInit() {}

  async greet(event: SubmitEvent, name: string): Promise<void> {
    event.preventDefault();
    if (this.tauri) {
      try {
        const text = await this.tauri.invoke<string>("greet", { name });
        this.greetingMessage = text ?? '';
      } catch (e) {
        this.greetingMessage = `Hello ${name}`;
      }
    } else {
      this.greetingMessage = `Hello ${name}`;
    }
  }
}
