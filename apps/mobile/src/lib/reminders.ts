import * as Notifications from 'expo-notifications';
export async function scheduleDailyGoal(hour=19,minute=0){
  const p=await Notifications.requestPermissionsAsync();
  if(p.status!=='granted') throw new Error('Notification permission was not granted.');
  await Notifications.cancelAllScheduledNotificationsAsync();
  return Notifications.scheduleNotificationAsync({content:{title:'EduCore daily goal',body:'Your study goal is waiting. Keep your streak going!'},trigger:{type:Notifications.SchedulableTriggerInputTypes.DAILY,hour,minute}});
}
