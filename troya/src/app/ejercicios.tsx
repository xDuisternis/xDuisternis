import { router } from 'expo-router';
import { ExerciseList } from '../features/ExercisePicker';
import { Screen } from '../ui/kit';
export default function Library() { return <Screen title="Ejercicios" scroll={false} pad={false}><ExerciseList onPick={(e) => router.push(`/ejercicio/${e.id}`)} /></Screen>; }
