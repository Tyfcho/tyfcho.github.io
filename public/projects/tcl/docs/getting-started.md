# Getting started

This guide covers the minimum steps to install TCL and understand what to configure first.

## 1. Check the requirements

For the current documented build:

- Java 25
- Paper 26.2
- TrainCarts, BKCommonLib and TCCoasters versions compatible with your server
- Gradle 9.x only if you are building TCL from source

Use the dependency versions required by the specific TCL release. Do not assume that the newest versions of the dependencies are always compatible.

## 2. Install the plugin

If you have a release JAR, place it in the server's `plugins/` directory.

To build from source instead, run this from the repository root:

```bash
./gradlew build
```

On Windows:

```bat
gradlew.bat build
```

The resulting plugin JAR is placed in `build/libs/`. To skip the automatic trailing version increment for one build, use `./gradlew build -PnoBump`.

Start the server and check the console. TCL needs its dependencies to be enabled; it disables itself if required TrainCarts or TCCoasters integration cannot be initialized.

## 3. Understand the basic terms

| Term | Meaning |
| --- | --- |
| **Channel** | A shared TRUE/FALSE state. Multiple parts of TCL can read or change the same channel. |
| **I/O point** | A physical button or sensor placed in the Minecraft world. |
| **Circuit** | A boolean formula that reads inputs and controls output channels. |
| **Factory** | The configuration container for one attraction or show. |
| **Panel** | The in-world operator board belonging to a factory. |
| **Panel slot** | One displayed control or status item on a panel. |
| **Claim** | An operator lock that gives one operator control of an attraction. |
| **Playbook** | An optional sequence of steps used for automatic operation in AUTO. |

A channel is the shared state. A button or panel slot is one way to interact with or display that state.

## 4. Recommended first setup

Follow this order when creating a new attraction:

1. Create a factory with `/tcl factory create attraction <name>`.
2. Create the physical I/O points you need with `/tcl io create ...`.
3. Assign the relevant I/O points to the factory's group.
4. Create and configure a circuit using the [circuit guide](circuits.md).
5. Place and configure the factory panel using the [panel guide](panels.md).
6. Test the inputs, channel states and outputs before connecting any live attraction mechanism.

The command guides linked above contain the full syntax and examples for each subsystem. Do not connect safety-critical equipment until the relevant interlocks and failure states have been tested.

## 5. Permissions and help

Most configuration commands require `tcl.admin`. Panel interaction and attraction claims use their own permissions; see [Permissions](permissions.md).

In game, run:

```
/tcl help
/tcl help <topic>
```

TCL provides context-aware TAB completion for command arguments.
