import React, {useState} from 'react';
import {View, StyleSheet} from 'react-native';
import {MobileSettingsList, MobileSettingsDetail, type SettingCategory} from '../settings';

export default function SettingsScreen() {
  const [selectedCategory, setSelectedCategory] = useState<SettingCategory | null>(null);

  return (
    <View style={styles.container}>
      {selectedCategory ? (
        <MobileSettingsDetail
          category={selectedCategory}
          onBack={() => setSelectedCategory(null)}
        />
      ) : (
        <MobileSettingsList onSelectCategory={setSelectedCategory} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
