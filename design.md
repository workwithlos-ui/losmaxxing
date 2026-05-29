# LosMaxxing Design Philosophy & System Architecture

## 1. Chosen Design Philosophy: "Asymmetric Low-Key Cybernetic"
To deliver a premium, high-end dashboard that feels "hand-crafted" and evokes a $100M brand aesthetic (similar to Whoop, Linear, and Stripe), we avoid the typical centered templates or standard purple gradients.

### Design Principles:
- **Asymmetric Sidebar Grid**: Main navigation and agent controls live on a slim, highly-tactile left sidebar. The workspace uses an asymmetric 3-column grid (Left: Quick Actions & Agent Status, Middle: Streak & Priority Core, Right: Morning Brief & Kernel Logs).
- **Low-Key Dark Contrast**: The background is a very deep, rich charcoal black (`oklch(0.12 0.01 250)`). Accents use neon cybernetic emerald (`oklch(0.85 0.25 140)`) to represent high-execution and safety, with warning amber (`oklch(0.75 0.15 60)`) for slips.
- **Glassmorphism & Depth**: Borders are ultra-thin (`border-white/5`) with high-blur backdrop filters. Interactive elements use extremely soft, layered drop shadows instead of harsh outlines.
- **Interactive Nuances**: Custom micro-interactions (active scale transitions of 160ms, physical click-down states, origin-aware popovers, and staggered list entry fades).
- **Typography Pairing**: Monospace font (`Geist Mono` / `JetBrains Mono` style) for status indicators, scores, and numbers; pairing with a clean, light-weight display sans for headlines to establish elite visual structure.

---

## 2. Screen & Agent Core Architecture

### Core Screens:
1. **The Command Center (Dashboard)**:
   - **Hero Streak Core**: Visualizes the 90-day alcohol streak, showing a circular physical gauge and a daily history calendar grid (Github-style execution squares).
   - **Today's Priorities**: Chief of Staff priorities with direct priority score rankings and check-off functionality.
   - **Agent Status Monitor**: Real-time status indicators for "Accountability Agent" and "Chief of Staff Agent" (Active, Idle, Thinking, Syncing).
   - **Kernel Event Feed**: Real-time log showing the event-sourced messages (`user.day_started.v1`, `accountability.habit_completed.v1`, etc.) being fired inside the Kernel.

2. **The Agent Inbox (Approvals & Commands)**:
   - Basic approval queue for agent actions requiring human verification.

3. **Chief of Staff Workspace**:
   - Displays historical morning briefs and allows trigger-generation of today's brief via OpenAI.

---

## 3. Database & Supabase Connectivity
The frontend connects directly to Supabase via a client utility, maintaining fully functional read/write state with Postgres. 
- Supabase Project URL: `https://yxbtqoqnjcynkyfvsyvo.supabase.co`
- Legacy Anon Key: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl4YnRxb3FuamN5bmt5ZnZzeXZvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc0MTU2MzAsImV4cCI6MjA5Mjk5MTYzMH0.-h5kYYCO887gT1AH17vlNlkkz5GI5l5zJi_IY_ps6kQ`
