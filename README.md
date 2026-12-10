# Legion Keyboard RGB GNOME extension

Adds a **Legion Keyboard RGB** tile to GNOME's system menu with:

- a 0–100% brightness slider in the main Quick Settings menu;
- static color presets;
- `Breath`, `Smooth`, and `Wave` effects.

The extension requires the [legion-kb-rgb](https://github.com/4JX/L5P-Keyboard-RGB) binary and Linux USB permissions described in the main [README](../README.md#usage). The app's GUI can remain open while the extension controls the keyboard.

The extension uses the keyboard's `High` mode above 50% and `Low` mode at 50%
and below. Preset colors are scaled toward black: at 50%, their highest RGB
channel is 10, and at 0% all channels are zero.

## Install

Build and install the application binary first, then run:

```sh
cd gnome-extension
./install.sh
```

Restart GNOME Shell and enable the extension:

```sh
gnome-extensions enable legion-kb-rgb@4jx.github.io
```

On Wayland, log out and back in to restart GNOME Shell. On X11, press
`Alt+F2`, enter `r`, and press Enter.

If `gnome-extensions enable` reports that the extension does not exist,
verify that it was installed under:

```text
~/.local/share/gnome-shell/extensions/legion-kb-rgb@4jx.github.io
```

The installer intentionally uses this location even when
`XDG_DATA_HOME` points to a different directory, as it commonly does in
VS Code terminals.

The extension supports GNOME Shell 45 through 51.

## Configure presets

Open **Extensions**, select **Legion Keyboard RGB**, and choose **Settings**.
The settings window lets you:

- show or hide built-in effects and colors;
- rename presets;
- change a preset between `Static`, `Breath`, `Smooth`, and `Wave`;
- add custom colors with a native color chooser;
- remove custom presets.
