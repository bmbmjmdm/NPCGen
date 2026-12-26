import React from 'react';
import {Alert, AppState, TextInput} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BlobUtil from 'react-native-blob-util';
import {pick, saveDocuments} from '@react-native-documents/picker';
import App from '../App';
import Picker from '../src/Picker.js';
import MultiSelect from '../src/MultiSelect.js';

const settle = (ms = 100) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });

const textOf = node =>
  typeof node === 'string'
    ? node
    : (node.children || []).map(child => textOf(child)).join('');

const press = async (tree, label) => {
  const target = tree.root
    .findAll(node => node.props.onPress && textOf(node) === label)
    .pop();
  await act(async () => target.props.onPress());
  await settle();
};

const pickerFor = (tree, value) =>
  tree.root
    .findAllByType(Picker)
    .find(picker =>
      React.Children.toArray(picker.props.children).some(
        option => option.props.value === value,
      ),
    );

const app = tree => tree.root.findByType(App).instance;

const start = async (intro = false) => {
  await AsyncStorage.clear();
  if (!intro) {
    await AsyncStorage.setItem(
      'messages',
      JSON.stringify({baseWarning: false, classWarning: false, intro: false}),
    );
  }
  let tree;
  await act(async () => {
    tree = renderer.create(<App />);
  });
  await settle();
  return tree;
};

const create = async tree => {
  await act(async () => app(tree).newCharacter('settingsNew'));
  await settle();
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('App', () => {
  it('walks a new user through the intro', async () => {
    const tree = await start(true);
    await create(tree);
    await act(async () => app(tree).showCharacter(0, true));
    await settle();
    await act(async () => app(tree).deleteCharacter());
    await settle();
    await act(async () => app(tree).showSettings(true));
    await act(async () => app(tree).showCustomize(true));
    expect(app(tree).state.messages.intro).toBe(false);
    act(() => tree.unmount());
  });

  it('creates, shows, deletes and saves characters', async () => {
    const tree = await start();
    await create(tree);
    await create(tree);
    const {characters} = app(tree).state;
    expect(characters).toHaveLength(2);
    expect(tree.root.findByType(TextInput).props.value).toBe(characters[1]);
    await act(async () => app(tree).showCharacter(0, true));
    await settle();
    expect(tree.root.findByType(TextInput).props.value).toBe(characters[0]);
    await act(async () => app(tree).deleteCharacter());
    await settle();
    expect(app(tree).state.characters).toEqual([characters[1]]);
    await act(async () => app(tree)._handleAppStateChange('background'));
    expect(JSON.parse(await AsyncStorage.getItem('characters'))).toEqual([
      characters[1],
    ]);
    await act(async () => app(tree).deleteCharacter());
    await settle();
    expect(app(tree).state.index).toBe(-1);
    act(() => tree.unmount());
  });

  it('changes a setting with the picker', async () => {
    const tree = await start();
    await act(async () => app(tree).showSettings(true));
    const picker = pickerFor(tree, 'tabaxi');
    await act(async () =>
      picker.findByProps({accessibilityRole: 'combobox'}).props.onPress(),
    );
    await press(tree, 'Tabaxi');
    expect(app(tree).state.settingsNew.Race).toBe('tabaxi');
    act(() => tree.unmount());
  });

  it('creates a class and an ability that needs it', async () => {
    const tree = await start();
    await act(async () => app(tree).showCustomize(true));
    await press(tree, 'Classes');
    await press(tree, 'New');
    await act(async () => app(tree).setSetting('Name', 'Chef', 'newTrait'));
    await act(async () => pickerFor(tree, 'wizard').props.onValueChange('wizard'));
    await press(tree, 'Save');
    const [chef] = app(tree).state.customTraits.classes;
    expect(chef.Name).toBe('Chef');

    await press(tree, 'Back');
    await press(tree, 'Abilities');
    await press(tree, 'New');
    await act(async () => app(tree).setSetting('Name', 'Flambe', 'newTrait'));
    await press(tree, 'Class Specific');
    const select = tree.root.findByType(MultiSelect);
    const option = select
      .findAllByProps({accessibilityRole: 'checkbox'})
      .find(node => node.props.onPress && textOf(node) === 'Chef');
    await act(async () => option.props.onPress());
    await press(tree, 'Save');
    expect(
      app(tree).state.customTraits.abilities[0].Requirements.Properties,
    ).toEqual([chef.id]);

    await act(async () => app(tree).setSetting('Class', chef.id, 'settingsNew'));
    await act(async () => app(tree).setSetting('Level', 2, 'settingsNew'));
    await create(tree);
    expect(app(tree).state.charText).toContain('Chef');
    act(() => tree.unmount());
  });

  it('imports what it exported', async () => {
    const tree = await start();
    await create(tree);
    await act(async () => app(tree).exportContent());
    expect(saveDocuments).toHaveBeenCalled();
    const [, exported] = BlobUtil.fs.writeFile.mock.calls.at(-1);
    const {characters} = app(tree).state;
    act(() => tree.unmount());

    const next = await start();
    pick.mockResolvedValue([{uri: 'file:///NPCG.txt'}]);
    BlobUtil.fs.readFile.mockResolvedValue(exported);
    await act(async () => app(next).importContent());
    expect(app(next).state.characters).toEqual(characters);
    act(() => next.unmount());
  });

  it('stops listening to the app state when unmounted', async () => {
    const remove = jest.fn();
    jest.spyOn(AppState, 'addEventListener').mockReturnValue({remove});
    const tree = await start();
    act(() => tree.unmount());
    expect(remove).toHaveBeenCalled();
  });
});
