import type { Folder, Routine } from '@log/core';
import { Button, ConfirmDialog, EmptyState, FolderHeader, IconButton, ListRow, RoutineCard, Sheet, size, SortList, space, T, useTheme } from '@log/design';
import * as Haptics from 'expo-haptics';
import { randomUUID } from 'expo-crypto';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { getMeta, setMeta } from '../../db/meta';
import { deleteFolder, foldFolder, moveFolder, moveRoutine, saveFolder } from '../../db/routines';
import { getStore, settings } from '../../lib/boot';
import { library, routines } from '../../lib/data';
import { t } from '../../lib/i18n';
import { useResource } from '../../lib/live';
import { emptyRoutine, useEditRoutine } from '../routines/useEditRoutine';
import { inFolder, NameSheet, useRoutineMenu } from '../routines/useRoutineMenu';
import { Screen } from '../shell/Screen';
import { fromRoutine, useStart } from '../workout/useStart';

/** The routines outside of any folder have no row of their own to remember this in. Only on this phone, as with folders. */
const MINE_FOLDED = 'mine_folded';

type Sorting = { what: 'folders' } | { what: 'routines'; folderId: string | null };
type FolderStep = { at: 'new' } | { at: 'menu' | 'rename' | 'delete'; folder: Folder };

/** S11. The other choice in the title, the trainer, and the programs come with milestone M8. */
export function TrainScreen() {
  const { large } = useTheme();
  const { list, folders } = useResource(routines);
  const { start, dialog } = useStart();
  const editing = useEditRoutine();
  const [sorting, setSorting] = useState<Sorting | null>(null);
  const [step, setStep] = useState<FolderStep | null>(null);
  const [folded, setFolded] = useState(() => getMeta(getStore(), MINE_FOLDED) === '1');
  const menu = useRoutineMenu({ edit: editing.edit, onSort: (r) => setSorting({ what: 'routines', folderId: r.folderId }) });
  const mine = list.filter((r) => r.folderId === null);
  const cards = (rs: Routine[]) => rs.map((r) => (
    <Card key={r.id} r={r} onStart={() => start(fromRoutine(r))} onMenu={() => menu.open(r)} onHold={rs.length > 1 ? () => setSorting({ what: 'routines', folderId: r.folderId }) : undefined} />
  ));
  if (sorting) return <Sorter sorting={sorting} onDone={() => setSorting(null)} />;
  return (
    <Screen title={t('tabs.train')} big>
      <View style={{ paddingHorizontal: size.gutter, gap: space[3] }}>
        <Button label={t('train.start')} icon="plus" full onPress={() => start()} />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: space[2] }}>
          <T kind="title" accessibilityRole="header" style={{ flexShrink: 1 }}>{t('train.routines')}</T>
          <IconButton icon="folderPlus" label={t('train.folder.new')} onPress={() => setStep({ at: 'new' })} />
        </View>
        <View style={{ flexDirection: large ? 'column' : 'row', gap: space[2] }}>
          <View style={!large && { flex: 1 }}><Button label={t('train.new')} icon="edit" variant="neutral" full onPress={() => editing.edit(emptyRoutine())} /></View>
        </View>
      </View>
      {!list.length && <EmptyState icon="train" title={t('train.empty.title')} detail={t('train.empty.detail')} />}
      {mine.length > 0 && (
        <View style={{ gap: space[2] }}>
          {folders.length > 0 && <FolderHeader title={t('train.mine')} count={mine.length} open={!folded} onToggle={() => { setMeta(getStore(), MINE_FOLDED, folded ? '0' : '1'); setFolded(!folded); }} />}
          {!(folded && folders.length > 0) && cards(mine)}
        </View>
      )}
      {folders.map((folder) => {
        const inside = list.filter((r) => r.folderId === folder.id);
        return (
          <View key={folder.id} style={{ gap: space[2] }}>
            <FolderHeader
              title={folder.title} count={inside.length} open={!folder.collapsed} menuLabel={t('train.folder.menu', { title: folder.title })}
              onToggle={() => { foldFolder(getStore(), folder.id, !folder.collapsed); routines.refresh(); }}
              onMenu={() => setStep({ at: 'menu', folder })} onHold={folders.length > 1 ? () => setSorting({ what: 'folders' }) : undefined}
            />
            {!folder.collapsed && (inside.length ? cards(inside) : <T kind="small" color="textMuted" style={{ paddingHorizontal: size.gutter }}>{t('train.folder.empty')}</T>)}
          </View>
        );
      })}
      <FolderSheets step={step} onStep={setStep} onSort={setSorting} onNew={(folderId) => editing.edit(emptyRoutine(folderId))} />
      {menu.sheets}
      {editing.dialog}
      {dialog}
    </Screen>
  );
}

function Card({ r, onStart, onMenu, onHold }: { r: Routine; onStart: () => void; onMenu: () => void; onHold?: () => void }) {
  const router = useRouter();
  const { byId } = useResource(library);
  return (
    <RoutineCard
      title={r.title} exercises={r.exercises.flatMap((e) => byId.get(e.exerciseId)?.name ?? []).join(', ')} start={t('train.routine.start')} menuLabel={t('train.folder.menu', { title: r.title })}
      onOpen={() => router.push({ pathname: '/routines/[id]', params: { id: r.id } })} onStart={onStart} onMenu={onMenu} onHold={onHold}
    />
  );
}

function FolderSheets({ step, onStep, onSort, onNew }: { step: FolderStep | null; onStep: (s: FolderStep | null) => void; onSort: (s: Sorting) => void; onNew: (folderId: string) => void }) {
  const { folders } = useResource(routines);
  const close = () => onStep(null);
  const change = (run: () => void) => { close(); run(); routines.refresh(); };
  if (!step) return null;
  if (step.at === 'new') return <NameSheet title={t('train.folder.new')} label={t('train.folder.name')} done={t('common.save')} onClose={close} onDone={(title) => change(() => saveFolder(getStore(), { id: randomUUID(), title }))} />;
  const { folder } = step;
  const count = inFolder(folder.id).length;
  const at = folders.findIndex((f) => f.id === folder.id);
  const by = (n: number) => () => change(() => moveFolder(getStore(), folder.id, at + n));
  if (step.at === 'rename') return <NameSheet title={t('train.folder.rename')} label={t('train.folder.name')} value={folder.title} done={t('common.save')} onClose={close} onDone={(title) => change(() => saveFolder(getStore(), { id: folder.id, title }))} />;
  if (step.at === 'delete') return (
    <ConfirmDialog
      open title={t('train.folder.delete.title', { title: folder.title })} message={count ? t('train.folder.delete.detail', { count }) : t('train.folder.delete.empty')} confirm={t('train.folder.delete')} cancel={t('common.cancel')}
      destructive onCancel={close} onConfirm={() => change(() => deleteFolder(getStore(), folder.id))}
    />
  );
  return (
    <Sheet open title={folder.title} onClose={close}>
      <ListRow title={t('train.new')} icon="plus" acts onPress={() => { close(); onNew(folder.id); }} />
      <ListRow title={t('train.folder.rename')} icon="edit" onPress={() => onStep({ at: 'rename', folder })} />
      {count > 1 && <ListRow title={t('train.sort.routines')} icon="drag" acts onPress={() => { close(); onSort({ what: 'routines', folderId: folder.id }); }} />}
      {at > 0 && <ListRow title={t('train.up')} icon="up" acts onPress={by(-1)} />}
      {at < folders.length - 1 && <ListRow title={t('train.down')} icon="down" acts onPress={by(1)} />}
      {folders.length > 1 && <ListRow title={t('train.sort.folders')} icon="drag" acts onPress={() => { close(); onSort({ what: 'folders' }); }} />}
      <ListRow title={t('train.folder.delete')} icon="trash" danger onPress={() => onStep({ at: 'delete', folder })} />
    </Sheet>
  );
}

function Sorter({ sorting, onDone }: { sorting: Sorting; onDone: () => void }) {
  const { list, folders } = useResource(routines);
  const items = sorting.what === 'folders'
    ? folders.map((f) => ({ id: f.id, title: f.title, detail: t('train.count', { count: list.filter((r) => r.folderId === f.id).length }) }))
    : list.filter((r) => r.folderId === sorting.folderId).map((r) => ({ id: r.id, title: r.title, detail: t('routine.exercises', { count: r.exercises.length }) }));
  return (
    <Screen
      title={t(sorting.what === 'folders' ? 'train.sort.folders' : 'train.sort.routines')} big
      footer={<View style={{ padding: size.gutter }}><Button label={t('common.done')} full onPress={onDone} /></View>}
      body={
        <View style={{ flex: 1 }}>
          <SortList
            items={items} header={<T kind="small" color="textMuted" style={{ paddingHorizontal: size.gutter, paddingBottom: space[3] }}>{t('train.sort.hint')}</T>}
            onPass={() => { if (settings.get().vibrate) void Haptics.selectionAsync(); }}
            onMove={(id, to) => {
              if (sorting.what === 'folders') moveFolder(getStore(), id, to);
              else moveRoutine(getStore(), id, sorting.folderId, to);
              routines.refresh();
            }}
          />
        </View>
      }
    />
  );
}
