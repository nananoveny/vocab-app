import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import {
  EncodingType,
  cacheDirectory,
  deleteAsync,
  documentDirectory,
  readAsStringAsync,
  writeAsStringAsync,
} from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { VocabularyCard } from '@/components/vocabulary-card';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useSavedWords } from '@/hooks/use-saved-words';
import { useOxfordProgress } from '@/hooks/use-oxford-progress';
import {
  buildUserBackup,
  createBackupFileName,
  buildOxfordListExport,
  createOxfordListFileName,
  parseUserBackup,
  restoreUserBackup,
} from '@/services/user-backup';
import rawOxfordWords from '@/data/oxford-3000.json';
import type { OxfordWord } from '@/types/oxford';

const OXFORD_WORDS = rawOxfordWords as OxfordWord[];

function normalize(word: string) {
  return word.trim().toLowerCase();
}

export default function SavedScreen() {
  const { groupedByDate, loading, removeWord, savedWords, refresh } = useSavedWords();
  const uniqueOxfordWords = useMemo(() => {
    const seen = new Set<string>();
    return OXFORD_WORDS.filter((item) => {
      const key = normalize(item.headword);
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }, []);
  const {
    favouriteList,
    learnedList,
  } = useOxfordProgress(uniqueOxfordWords);
  const colorScheme = useColorScheme();
  const palette = Colors[colorScheme ?? 'light'];
  const isDark = colorScheme === 'dark';
  const subtitleColor = isDark ? '#9aa8b8' : '#556987';
  const stateTextColor = isDark ? '#9aa8b8' : '#5b7083';
  const emptyBackground = isDark ? 'rgba(24,36,44,0.9)' : '#f5fbff';
  const emptyBorder = isDark ? 'rgba(148,163,184,0.3)' : '#c8d9e6';
  const sectionCountColor = isDark ? palette.tint : '#2d6a4f';
  const actionBackground = isDark ? 'rgba(23,34,44,0.85)' : '#e7f5ff';
  const actionBorder = isDark ? 'rgba(148,163,184,0.3)' : '#bcd4ff';
  const actionSubtitleColor = isDark ? '#9aa8b8' : '#4c6e91';
  const importIconColor = isDark ? '#4ade80' : '#166534';
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [exportingOxford, setExportingOxford] = useState<'learned' | 'favourites' | null>(null);
  const exportingLearned = exportingOxford === 'learned';
  const exportingFavourites = exportingOxford === 'favourites';
  const actionsDisabled = exporting || importing || exportingOxford !== null;

  const handleExport = useCallback(async () => {
    if (exporting) {
      return;
    }
    setExporting(true);
    try {
      const backup = await buildUserBackup();
      const fileName = createBackupFileName();
      const targetDir = cacheDirectory ?? documentDirectory;
      if (!targetDir) {
        throw new Error('Thiết bị không hỗ trợ tạo file sao lưu.');
      }
      const fileUri = `${targetDir}${fileName}`;
      await writeAsStringAsync(fileUri, JSON.stringify(backup, null, 2), {
        encoding: EncodingType.UTF8,
      });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/json',
          dialogTitle: 'Chia sẻ bản sao lưu VOC',
        });
        await deleteAsync(fileUri, { idempotent: true }).catch(() => {});
      } else {
        Alert.alert(
          'Đã tạo file sao lưu',
          `File được lưu tạm tại:\n${fileUri}\nHãy sao chép file này để lưu trữ an toàn.`,
        );
      }
    } catch (error) {
      console.warn('Không thể xuất dữ liệu cá nhân', error);
      Alert.alert(
        'Xuất dữ liệu thất bại',
        error instanceof Error ? error.message : 'Vui lòng thử lại sau.',
      );
    } finally {
      setExporting(false);
    }
  }, [exporting]);

  const handleExportOxfordList = useCallback(
    async (type: 'learned' | 'favourites') => {
      if (exportingOxford) {
        return;
      }

      const items = type === 'learned' ? learnedList : favouriteList;
      if (!items.length) {
        Alert.alert(
          'Danh sách trống',
          type === 'learned'
            ? 'Bạn chưa đánh dấu từ nào là đã học.'
            : 'Bạn chưa có từ yêu thích nào.',
        );
        return;
      }

      setExportingOxford(type);

      try {
        const payload = buildOxfordListExport(type, items);
        const fileName = createOxfordListFileName(type);
        const targetDir = cacheDirectory ?? documentDirectory;
        if (!targetDir) {
          throw new Error('Thiết bị không hỗ trợ tạo file JSON.');
        }
        const fileUri = `${targetDir}${fileName}`;
        await writeAsStringAsync(fileUri, JSON.stringify(payload, null, 2), {
          encoding: EncodingType.UTF8,
        });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(fileUri, {
            mimeType: 'application/json',
            dialogTitle:
              type === 'learned'
                ? 'Chia sẻ danh sách từ đã học'
                : 'Chia sẻ danh sách từ yêu thích',
          });
          await deleteAsync(fileUri, { idempotent: true }).catch(() => {});
        } else {
          Alert.alert(
            'Đã tạo file JSON',
            `File được lưu tạm tại:\n${fileUri}\nHãy sao chép file này để lưu trữ an toàn.`,
          );
        }
      } catch (error) {
        console.warn('Không thể xuất danh sách Oxford', error);
        Alert.alert(
          'Xuất dữ liệu thất bại',
          error instanceof Error ? error.message : 'Vui lòng thử lại sau.',
        );
      } finally {
        setExportingOxford(null);
      }
    },
    [exportingOxford, favouriteList, learnedList],
  );

  const handleImport = useCallback(async () => {
    if (importing) {
      return;
    }
    setImporting(true);
    try {
      const pickerResult = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (
        ('canceled' in pickerResult && pickerResult.canceled) ||
        ('type' in pickerResult && pickerResult.type === 'cancel')
      ) {
        return;
      }

      const asset =
        'assets' in pickerResult && Array.isArray(pickerResult.assets) && pickerResult.assets.length
          ? pickerResult.assets[0]
          : pickerResult;

      const uri =
        asset && typeof asset === 'object' && 'uri' in asset && typeof asset.uri === 'string'
          ? asset.uri
          : null;

      if (!uri) {
        throw new Error('Không thể đọc file đã chọn.');
      }

      const contents = await readAsStringAsync(uri, {
        encoding: EncodingType.UTF8,
      });

      const payload = parseUserBackup(contents);

      await restoreUserBackup(payload);
      await refresh();

      Alert.alert('Khôi phục thành công', 'Dữ liệu cá nhân của bạn đã được cập nhật.');
    } catch (error) {
      if ((error as Error | undefined)?.name === 'AbortError') {
        return;
      }
      console.warn('Không thể khôi phục dữ liệu cá nhân', error);
      Alert.alert(
        'Khôi phục thất bại',
        error instanceof Error
          ? error.message
          : 'Hãy chọn file JSON sao lưu hợp lệ và thử lại.',
      );
    } finally {
      setImporting(false);
    }
  }, [importing, refresh]);

  const totalDays = useMemo(() => groupedByDate.length, [groupedByDate]);

  return (
    <ThemedView style={styles.wrapper}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <ThemedText type="title">Từ đã lưu</ThemedText>
          <ThemedText style={[styles.subtitle, { color: subtitleColor }]}>
            Bạn có {savedWords.length} từ trong bộ sưu tập, trải dài {totalDays} ngày ôn luyện.
          </ThemedText>
        </View>

        <View style={styles.actions}>
          <Pressable
            onPress={handleExport}
            disabled={actionsDisabled}
            style={({ pressed }) => [
              styles.actionButton,
              { backgroundColor: actionBackground, borderColor: actionBorder },
              actionsDisabled && styles.actionButtonDisabled,
              pressed && styles.actionButtonPressed,
            ]}>
            <View
              style={[
                styles.actionIconWrapper,
                { backgroundColor: isDark ? 'rgba(64,99,148,0.25)' : '#d0e4ff' },
              ]}>
              <IconSymbol name="square.and.arrow.up" size={20} color={palette.tint} />
            </View>
            <View style={styles.actionText}>
              <ThemedText type="subtitle">Xuất dữ liệu</ThemedText>
              <ThemedText style={[styles.actionSubtitle, { color: actionSubtitleColor }]}>
                {exporting
                  ? 'Đang tạo file sao lưu...'
                  : 'Lưu dữ liệu cá nhân thành file JSON.'}
              </ThemedText>
            </View>
          </Pressable>

          <Pressable
            onPress={() => handleExportOxfordList('learned')}
            disabled={actionsDisabled}
            style={({ pressed }) => [
              styles.actionButton,
              { backgroundColor: actionBackground, borderColor: actionBorder },
              actionsDisabled && styles.actionButtonDisabled,
              pressed && styles.actionButtonPressed,
            ]}>
            <View
              style={[
                styles.actionIconWrapper,
                { backgroundColor: isDark ? 'rgba(251,191,36,0.12)' : '#fef3c7' },
              ]}>
              <IconSymbol
                name="checkmark.circle.fill"
                size={20}
                color={isDark ? '#fde68a' : '#b45309'}
              />
            </View>
            <View style={styles.actionText}>
              <ThemedText type="subtitle">Xuất từ đã học</ThemedText>
              <ThemedText style={[styles.actionSubtitle, { color: actionSubtitleColor }]}>
                {exportingLearned
                  ? 'Đang xuất danh sách đã học...'
                  : 'Tạo file JSON danh sách từ đã học.'}
              </ThemedText>
            </View>
          </Pressable>

          <Pressable
            onPress={() => handleExportOxfordList('favourites')}
            disabled={actionsDisabled}
            style={({ pressed }) => [
              styles.actionButton,
              { backgroundColor: actionBackground, borderColor: actionBorder },
              actionsDisabled && styles.actionButtonDisabled,
              pressed && styles.actionButtonPressed,
            ]}>
            <View
              style={[
                styles.actionIconWrapper,
                { backgroundColor: isDark ? 'rgba(244,114,182,0.15)' : '#ffe4e6' },
              ]}>
              <IconSymbol
                name="heart.fill"
                size={20}
                color={isDark ? '#f9a8d4' : '#be123c'}
              />
            </View>
            <View style={styles.actionText}>
              <ThemedText type="subtitle">Xuất từ yêu thích</ThemedText>
              <ThemedText style={[styles.actionSubtitle, { color: actionSubtitleColor }]}>
                {exportingFavourites
                  ? 'Đang xuất danh sách yêu thích...'
                  : 'Lưu danh sách yêu thích thành JSON.'}
              </ThemedText>
            </View>
          </Pressable>

          <Pressable
            onPress={handleImport}
            disabled={actionsDisabled}
            style={({ pressed }) => [
              styles.actionButton,
              { backgroundColor: actionBackground, borderColor: actionBorder },
              actionsDisabled && styles.actionButtonDisabled,
              pressed && styles.actionButtonPressed,
            ]}>
            <View
              style={[
                styles.actionIconWrapper,
                { backgroundColor: isDark ? 'rgba(34,197,94,0.2)' : '#ccebd7' },
              ]}>
              <IconSymbol name="square.and.arrow.down" size={20} color={importIconColor} />
            </View>
            <View style={styles.actionText}>
              <ThemedText type="subtitle">Khôi phục dữ liệu</ThemedText>
              <ThemedText style={[styles.actionSubtitle, { color: actionSubtitleColor }]}>
                {importing
                  ? 'Đang xử lý file sao lưu...'
                  : 'Chọn file JSON đã xuất để khôi phục.'}
              </ThemedText>
            </View>
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.stateWrapper}>
            <ActivityIndicator size="large" color={palette.tint} />
            <ThemedText style={[styles.stateText, { color: stateTextColor }]}>
              Đang tải dữ liệu...
            </ThemedText>
          </View>
        ) : null}

        {!loading && !savedWords.length ? (
          <View
            style={[
              styles.emptyState,
              { backgroundColor: emptyBackground, borderColor: emptyBorder },
            ]}>
            <IconSymbol name="bookmark" size={32} color={palette.icon} />
            <ThemedText type="subtitle">Chưa có từ nào</ThemedText>
            <ThemedText style={[styles.stateText, { color: stateTextColor }]}>
              Lưu các từ bạn thích trong trang Tra cứu để theo dõi tiến độ học tập.
            </ThemedText>
          </View>
        ) : null}

        {groupedByDate.map((group) => (
          <View key={group.label} style={styles.section}>
            <View style={styles.sectionHeader}>
              <IconSymbol name="calendar" size={18} color={palette.icon} />
              <ThemedText type="subtitle" style={styles.sectionTitle}>
                {group.label}
              </ThemedText>
              <ThemedText style={[styles.sectionCount, { color: sectionCountColor }]}>
                {group.items.length} từ
              </ThemedText>
            </View>
            <View style={styles.sectionBody}>
              {group.items.map((item) => (
                <VocabularyCard
                  key={`${item.word}-${item.savedAt}`}
                  entry={item}
                  isSaved
                  showAction
                  actionLabel="Xóa khỏi danh sách"
                  onActionPress={() => removeWord(item.word)}
                />
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  container: {
    padding: 24,
    gap: 24,
  },
  actions: {
    gap: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  actionButtonPressed: {
    opacity: 0.75,
  },
  actionButtonDisabled: {
    opacity: 0.6,
  },
  actionIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    flex: 1,
    gap: 2,
  },
  actionSubtitle: {
    fontSize: 14,
  },
  header: {
    gap: 8,
  },
  subtitle: {
    lineHeight: 22,
  },
  stateWrapper: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 24,
  },
  stateText: {
    textAlign: 'center',
  },
  emptyState: {
    padding: 32,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    gap: 12,
  },
  section: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    flex: 1,
  },
  sectionCount: {
    fontSize: 14,
  },
  sectionBody: {
    gap: 12,
  },
});
