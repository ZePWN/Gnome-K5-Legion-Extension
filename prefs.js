import Adw from 'gi://Adw';
import Gdk from 'gi://Gdk';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk';

import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

const EFFECTS = ['Static', 'Breath', 'Smooth', 'Wave'];
const BUILTIN_IDS = ['red', 'green', 'blue', 'white', 'breath', 'smooth', 'wave'];

export default class LegionKeyboardRgbPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        this._settings = this.getSettings();
        this._presets = this._loadPresets();

        const page = new Adw.PreferencesPage({
            title: 'Keyboard presets',
            icon_name: 'input-keyboard-symbolic',
        });
        const group = new Adw.PreferencesGroup({
            title: 'Panel presets',
            description: 'Choose which presets appear in the Quick Settings menu.',
        });
        page.add(group);

        for (const preset of this._presets)
            group.add(this._createPresetRow(preset));

        const actions = new Adw.PreferencesGroup();
        const addButton = new Gtk.Button({
            label: 'Add custom color',
            icon_name: 'list-add-symbolic',
            css_classes: ['suggested-action'],
            halign: Gtk.Align.CENTER,
            margin_top: 12,
            margin_bottom: 12,
        });
        addButton.connect('clicked', () => this._addPreset(group));
        actions.add(addButton);
        page.add(actions);

        window.add(page);
        window.set_default_size(620, 680);
    }

    _createPresetRow(preset) {
        const row = new Adw.ExpanderRow({
            title: preset.label,
            subtitle: preset.effect,
        });

        const enabled = new Adw.SwitchRow({
            title: 'Show in Quick Settings',
            active: preset.enabled !== false,
        });
        enabled.connect('notify::active', () => {
            preset.enabled = enabled.active;
            this._save();
        });
        row.add_row(enabled);

        const name = new Adw.EntryRow({title: 'Name'});
        name.text = preset.label;
        name.connect('changed', () => {
            preset.label = name.text;
            row.title = name.text;
            this._save();
        });
        row.add_row(name);

        const effect = new Adw.ComboRow({
            title: 'Effect',
            model: Gtk.StringList.new(EFFECTS),
        });
        effect.selected = Math.max(0, EFFECTS.indexOf(preset.effect));
        effect.connect('notify::selected', () => {
            preset.effect = EFFECTS[effect.selected];
            row.subtitle = preset.effect;
            colorRow.visible = preset.effect === 'Static' || preset.effect === 'Breath';
            if (preset.effect === 'Static' || preset.effect === 'Breath')
                preset.colors ??= [255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255];
            this._save();
        });
        row.add_row(effect);

        const colorRow = new Adw.ActionRow({title: 'Color'});
        const colorButton = new Gtk.ColorDialogButton({
            dialog: new Gtk.ColorDialog(),
            rgba: this._rgbaForPreset(preset),
            valign: Gtk.Align.CENTER,
        });
        colorButton.connect('notify::rgba', () => {
            const {red, green, blue} = colorButton.rgba;
            const channel = value => Math.round(value * 255);
            const rgb = [channel(red), channel(green), channel(blue)];
            preset.colors = [...rgb, ...rgb, ...rgb, ...rgb];
            this._save();
        });
        colorRow.add_suffix(colorButton);
        colorRow.visible = preset.effect === 'Static' || preset.effect === 'Breath';
        row.add_row(colorRow);

        if (!BUILTIN_IDS.includes(preset.id)) {
            const removeRow = new Adw.ActionRow({
                title: 'Remove preset',
            });
            const removeButton = new Gtk.Button({
                icon_name: 'user-trash-symbolic',
                tooltip_text: 'Remove preset',
                valign: Gtk.Align.CENTER,
                css_classes: ['destructive-action'],
            });
            removeButton.connect('clicked', () => {
                this._presets = this._presets.filter(item => item.id !== preset.id);
                row.destroy();
                this._save();
            });
            removeRow.add_suffix(removeButton);
            row.add_row(removeRow);
        }

        return row;
    }

    _addPreset(group) {
        const preset = {
            id: `custom-${GLib.uuid_string_random()}`,
            label: 'Custom color',
            effect: 'Static',
            colors: [255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255],
            enabled: true,
        };
        this._presets.push(preset);
        group.add(this._createPresetRow(preset));
        this._save();
    }

    _loadPresets() {
        try {
            const presets = JSON.parse(this._settings.get_string('presets'));
            if (Array.isArray(presets))
                return presets;
        } catch (error) {
            console.error(`Legion Keyboard RGB: ${error.message || String(error)}`);
        }
        return [];
    }

    _rgbaForPreset(preset) {
        const [red = 255, green = 255, blue = 255] = preset.colors ?? [];
        const rgba = new Gdk.RGBA();
        rgba.red = red / 255;
        rgba.green = green / 255;
        rgba.blue = blue / 255;
        rgba.alpha = 1;
        return rgba;
    }

    _save() {
        this._settings.set_string('presets', JSON.stringify(this._presets));
    }
}
