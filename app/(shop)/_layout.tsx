import { Stack } from 'expo-router';

export default function ShopLayout() {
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
        name="service-order/create"
        options={{ title: 'Nova Ordem de Servico' }}
      />
      <Stack.Screen
        name="service-order/[id]"
        options={{ title: 'Ordem de Servico' }}
      />
      <Stack.Screen
        name="video/record"
        options={{ title: 'Gravar Video', headerShown: false }}
      />
      <Stack.Screen
        name="video/review"
        options={{ title: 'Revisar Video' }}
      />
      <Stack.Screen
        name="video/processing"
        options={{ title: 'Processando Video', headerBackVisible: false }}
      />
      <Stack.Screen
        name="quote/review"
        options={{ title: 'Revisar Cotacao' }}
      />
      <Stack.Screen
        name="quote/responses"
        options={{ title: 'Respostas de Cotacao' }}
      />
      <Stack.Screen
        name="budget/create"
        options={{ title: 'Criar Orcamento' }}
      />
      <Stack.Screen
        name="budget/[id]"
        options={{ title: 'Detalhes do Orcamento' }}
      />
    </Stack>
  );
}
