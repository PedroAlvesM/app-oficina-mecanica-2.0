import { Stack } from 'expo-router';

export default function ClientLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#fff' },
        headerTintColor: '#1e293b',
        headerTitleStyle: { fontWeight: '600' },
        headerBackTitle: 'Voltar',
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="budget/[id]"
        options={{ title: 'Detalhes do Orcamento' }}
      />
      <Stack.Screen
        name="vehicle/add"
        options={{ title: 'Adicionar Veiculo' }}
      />
    </Stack>
  );
}
