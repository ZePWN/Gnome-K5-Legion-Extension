import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import * as QuickSettings from 'resource:///org/gnome/shell/ui/quickSettings.js';

const DEFAULT_PRESETS = [
    {
        id: 'red',
        label: 'Red',
        effect: 'Static',
        colors: [255, 0, 0, 255, 0, 0, 255, 0, 0, 255, 0, 0],
        enabled: true,
    },
    {
        id: 'green',
        label: 'Green',
        effect: 'Static',
        colors: [0, 255, 0, 0, 255, 0, 0, 255, 0, 0, 255, 0],
        enabled: true,
    },
    {
        id: 'blue',
        label: 'Blue',
        effect: 'Static',
        colors: [0, 0, 255, 0, 0, 255, 0, 0, 255, 0, 0, 255],
        enabled: true,
    },
    {
        id: 'white',
        label: 'White',
        effect: 'Static',
        colors: [255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255],
        enabled: true,
    },
    {
        id: 'breath',
        label: 'Breath',
        effect: 'Breath',
        colors: [255, 0, 0, 0, 255, 0, 0, 0, 255, 255, 255, 0],
        enabled: true,
    },
    {
        id: 'smooth',
        label: 'Smooth',
        effect: 'Smooth',
        enabled: true,
    },
    {
        id: 'wave',
        label: 'Wave',
        effect: 'Wave',
        enabled: true,
    },
];

export default class LegionKeyboardRgbExtension extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._presets = this._loadPresets();
        this._settings.connectObject(
            'changed::presets',
            () => this._onPresetsChanged(),
            this
        );
        const savedBrightness = this._settings.get_int('brightness');
        if (savedBrightness <= 2)
            this._settings.set_int('brightness', 100);

        this._applyPromise = Promise.resolve();
        this._applyTimeoutId = 0;
        this._selectedPreset = this._settings.get_string('selected-preset');
        if (!this._presets.some(preset => preset.id === this._selectedPreset && preset.enabled))
            this._selectedPreset = 'white';

        this._indicator = new QuickSettings.SystemIndicator();
        this._toggle = new QuickSettings.QuickMenuToggle({
            title: 'Legion Keyboard RGB',
            subtitle: 'Brightness and presets',
            iconName: 'input-keyboard-symbolic',
            toggleMode: false,
        });

        this._indicator.quickSettingsItems.push(this._toggle);
        this._buildBrightnessItem();
        this._buildPresetMenu();
        Main.panel.statusArea.quickSettings.addExternalIndicator(this._indicator);
    }

    disable() {
        if (this._applyTimeoutId) {
            GLib.source_remove(this._applyTimeoutId);
            this._applyTimeoutId = 0;
        }

        this._brightnessItem?.destroy();
        this._brightnessItem = null;
        this._brightnessSlider?.disconnectObject(this);
        this._brightnessSlider = null;
        this._presetItems?.clear();
        this._presetItems = null;
        this._indicator?.destroy();
        this._indicator = null;
        this._toggle = null;
        this._settings?.disconnectObject(this);
        this._settings = null;
        this._applyPromise = null;
    }

    _buildBrightnessItem() {
        this._brightnessItem = new QuickSettings.QuickSlider({
            iconName: 'input-keyboard-symbolic',
        });
        this._brightnessSlider = this._brightnessItem.slider;
        this._brightnessSlider.accessible_name = 'Keyboard brightness';
        this._brightnessSlider.value =
            this._settings.get_int('brightness') / 100;

        const quickSettingsMenu = Main.panel.statusArea.quickSettings.menu;
        const screenBrightnessItem = quickSettingsMenu._grid
            .get_children()
            .find(item => item.iconName === 'display-brightness-symbolic');
        const nextItem = screenBrightnessItem?.get_next_sibling();

        if (nextItem)
            quickSettingsMenu.insertItemBefore(this._brightnessItem, nextItem, 2);
        else
            quickSettingsMenu.addItem(this._brightnessItem, 2);

        this._brightnessSlider.connectObject('notify::value', () => {
            if (this._applyTimeoutId)
                GLib.source_remove(this._applyTimeoutId);

            this._applyTimeoutId = GLib.timeout_add(
                GLib.PRIORITY_DEFAULT,
                120,
                () => {
                    this._applyTimeoutId = 0;
                    this._queueApply();
                    return GLib.SOURCE_REMOVE;
                }
            );
        }, this);
    }

    _buildPresetMenu() {
        this._toggle.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        this._presetItems = new Map();

        for (const preset of this._presets.filter(item => item.enabled)) {
            const item = new PopupMenu.PopupMenuItem(preset.label);
            item.connect('activate', () => this._selectPreset(preset.id));
            this._presetItems.set(preset.id, item);
            this._toggle.menu.addMenuItem(item);
        }

        this._updateOrnaments();
    }

    _selectPreset(presetId) {
        this._selectedPreset = presetId;
        this._settings.set_string('selected-preset', presetId);
        this._updateOrnaments();
        this._queueApply();
    }

    _loadPresets() {
        try {
            const presets = JSON.parse(this._settings.get_string('presets'));
            if (!Array.isArray(presets))
                throw new TypeError('Presets must be an array');
            return presets;
        } catch (error) {
            console.error(`Legion Keyboard RGB: ${error.message || String(error)}`);
            return DEFAULT_PRESETS;
        }
    }

    _onPresetsChanged() {
        this._presets = this._loadPresets();
        if (!this._presets.some(preset => preset.id === this._selectedPreset && preset.enabled))
            this._selectedPreset = this._presets.find(preset => preset.enabled)?.id ?? '';

        if (this._selectedPreset)
            this._settings.set_string('selected-preset', this._selectedPreset);

        for (const item of this._presetItems.values())
            item.destroy();
        this._presetItems.clear();

        for (const preset of this._presets.filter(item => item.enabled)) {
            const item = new PopupMenu.PopupMenuItem(preset.label);
            item.connect('activate', () => this._selectPreset(preset.id));
            this._presetItems.set(preset.id, item);
            this._toggle.menu.addMenuItem(item);
        }

        this._updateOrnaments();
    }

    _updateOrnaments() {
        for (const [presetId, item] of this._presetItems) {
            item.setOrnament(presetId === this._selectedPreset
                ? PopupMenu.Ornament.CHECK
                : PopupMenu.Ornament.NONE);
        }
    }

    _queueApply() {
        const brightness = Math.round(this._brightnessSlider.value * 100);
        this._settings.set_int('brightness', brightness);

        this._applyPromise = this._applyPromise
            .then(() => this._applyPreset(brightness))
            .catch(error => {
                console.error(
                    `Legion Keyboard RGB: ${error.message || String(error)}`
                );
            });
    }

    async _applyPreset(brightness) {
        const preset = this._presets.find(item => item.id === this._selectedPreset);
        if (!preset)
            throw new Error('The selected keyboard preset is disabled or unavailable.');
        const executable = this._findExecutable();
        const argv = [
            executable,
            'set',
            '--effect',
            preset.effect,
            '--brightness',
            brightness > 50 ? 'High' : 'Low',
        ];

        if (preset.colors) {
            const colors = this._scaleColors(preset.colors, brightness);
            argv.push('--colors', colors.join(','));
        }

        const process = Gio.Subprocess.new(
            argv,
            Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE
        );
        const [, stderr] = await process.communicate_utf8_async(null, null);

        if (!process.get_successful()) {
            const detail = stderr.trim();
            throw new Error(detail || 'The keyboard command failed.');
        }
    }

    _scaleColors(colors, brightness) {
        const maximum = Math.max(...colors);
        if (maximum === 0 || brightness === 100)
            return colors;

        const targetMaximum = brightness <= 50
            ? brightness / 5
            : 10 + ((brightness - 50) / 50) * (maximum - 10);
        const scale = targetMaximum / maximum;

        return colors.map(color => Math.round(color * scale));
    }

    _findExecutable() {
        const candidates = [
            GLib.find_program_in_path('legion-kb-rgb'),
            GLib.build_filenamev([GLib.get_home_dir(), '.local', 'bin', 'legion-kb-rgb']),
            GLib.build_filenamev([GLib.get_home_dir(), '.cargo', 'bin', 'legion-kb-rgb']),
            '/usr/local/bin/legion-kb-rgb',
            '/usr/bin/legion-kb-rgb',
        ];

        for (const candidate of candidates) {
            if (candidate && GLib.file_test(candidate, GLib.FileTest.IS_EXECUTABLE))
                return candidate;
        }

        throw new Error('legion-kb-rgb was not found in PATH or a standard install location.');
    }
}
