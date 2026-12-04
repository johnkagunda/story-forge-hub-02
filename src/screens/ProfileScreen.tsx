import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, Card, Avatar, Button, ActivityIndicator, Divider } from 'react-native-paper';
import { useAuth } from '../hooks/useAuth';
import { useProfile } from '../hooks/useProfile';

export function ProfileScreen() {
  const { user, signOut } = useAuth();
  const { profile, loading } = useProfile(user?.id);

  const handleSignOut = async () => {
    await signOut();
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Avatar.Text
          size={80}
          label={profile?.display_name?.substring(0, 2).toUpperCase() || 'U'}
          style={styles.avatar}
        />
        <Text variant="headlineSmall" style={styles.username}>
          {profile?.display_name || 'User'}
        </Text>
      </View>

      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleMedium">Account Information</Text>
          <Divider style={styles.divider} />
          
          <View style={styles.infoRow}>
            <Text variant="bodyMedium" style={styles.label}>
              Email
            </Text>
            <Text variant="bodyMedium">{user?.email}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text variant="bodyMedium" style={styles.label}>
              Member Since
            </Text>
            <Text variant="bodyMedium">
              {profile?.created_at
                ? new Date(profile.created_at).toLocaleDateString()
                : 'N/A'}
            </Text>
          </View>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleMedium">Statistics</Text>
          <Divider style={styles.divider} />
          
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text variant="headlineSmall">0</Text>
              <Text variant="bodySmall">Posts</Text>
            </View>
            <View style={styles.stat}>
              <Text variant="headlineSmall">0</Text>
              <Text variant="bodySmall">Followers</Text>
            </View>
            <View style={styles.stat}>
              <Text variant="headlineSmall">0</Text>
              <Text variant="bodySmall">Following</Text>
            </View>
          </View>
        </Card.Content>
      </Card>

      <Button
        mode="outlined"
        onPress={handleSignOut}
        style={styles.signOutButton}
        icon="logout"
      >
        Sign Out
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#fff',
    marginBottom: 16,
  },
  avatar: {
    marginBottom: 16,
  },
  username: {
    fontWeight: 'bold',
    marginBottom: 8,
  },
  bio: {
    textAlign: 'center',
    opacity: 0.7,
    marginTop: 8,
  },
  card: {
    marginHorizontal: 16,
    marginBottom: 16,
    elevation: 2,
  },
  divider: {
    marginVertical: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  label: {
    opacity: 0.6,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  stat: {
    alignItems: 'center',
  },
  signOutButton: {
    margin: 16,
    marginTop: 8,
  },
});
