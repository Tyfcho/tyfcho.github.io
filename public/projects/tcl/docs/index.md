# TrainCartsLogic

**TrainCartsLogic (TCL)** is a Minecraft server plugin for attraction and show-control systems. It connects physical controls, boolean logic, shared power channels, operator panels and automated attraction workflows.

Use this page as the starting point. Follow the sections below from top to bottom; each topic links to its own focused guide.

## Start here

<div class="grid cards" markdown>

- **Getting started**

  Install TCL, learn the core concepts and configure your first system.

  [Installation and first steps](getting-started.md)

- **Logic circuits**

  Combine inputs with boolean formulas, conditions, delays and outputs.

  [Circuit guide](circuits.md)

- **Power channels**

  Understand shared ON/OFF state used by circuits, buttons and panels.

  [Power guide](power.md)

- **Physical I/O**

  Configure world buttons, orientation, modes and groups.

  [I/O guide](io.md)

- **Factories and panels**

  Organize attractions, shows, operator controls, slabs and slots.

  [Factories](factories.md) · [Control panels](panels.md)

- **Claims and operation**

  Configure Safe Zones and exclusive operator ownership.

  [Claims guide](claims.md)

- **Automatic playbooks**

  Configure sequential AUTO operation, actions, transitions and safe states.

  [Playbook guide](playbooks.md) · [Operator guide](playbook-guide.md)

- **Reference and diagnostics**

  Find permissions, diagnostics and the layout of saved data.

  [Permissions](permissions.md) · [Diagnostics](diagnostics.md) · [Data files](reference/data-files.md)

</div>

## How TCL fits together

A typical attraction setup follows this sequence:

1. **Create a factory** to represent an attraction or show.
2. **Configure its I/O** by creating channels and assigning physical buttons.
3. **Build circuits** that evaluate inputs and drive output channels.
4. **Create a control panel** so operators can monitor sensors and use permitted controls.
5. **Configure claims** to ensure only the active operator can control the attraction.
6. **Add a playbook** when the attraction needs a managed sequence of automatic steps.

You do not need to configure every subsystem at once. Start with a factory, a small circuit and one physical input, then expand the setup.

## Documentation map

| Area | What it covers |
| --- | --- |
| Getting started | Installation and first configuration |
| Logic | Circuits, formulas, conditions and power channels |
| Controls | Physical I/O, factories and panels |
| Operations | Claims, reset rules, SCADA and playbooks |
| Reference | Permissions, diagnostics and data files |
| Architecture and testing | Internal storage design and implementation checklists |

## In-game help

Use the built-in command reference while playing:

```
/tcl help
/tcl help <page>
```

Available topics include circuits, power, I/O, panels, factories, claims, playbooks, resets, SCADA, testing and permissions. Use TAB completion to discover available command paths and arguments.

## Project links

- [GitHub repository](https://github.com/Tyfcho/TrainCartsLogic)
- [Open issues](https://github.com/Tyfcho/TrainCartsLogic/issues)
- [Report a bug or request a feature](https://github.com/Tyfcho/TrainCartsLogic/issues/new/choose)

## Compatibility

The current project documentation targets Java 25 and Paper 26.2. Check the release notes and repository before updating a production server.
