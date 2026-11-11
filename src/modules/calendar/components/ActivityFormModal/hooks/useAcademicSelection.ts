import { useCallback, useMemo } from "react";
import type { Degree, Faculty } from "@/modules/academics/api";

interface AcademicSelectionOptions {
  faculties: Faculty[];
  degrees: Degree[];
  selectedFacultyIds: number[];
  selectedDegreeIds: number[];
  onFacultyIdsChange?: (next: number[]) => void;
  onDegreeIdsChange?: (next: number[]) => void;
}

export function useAcademicSelection({
  faculties,
  degrees,
  selectedFacultyIds,
  selectedDegreeIds,
  onFacultyIdsChange,
  onDegreeIdsChange,
}: AcademicSelectionOptions) {
  const allFacultyIds = useMemo(
    () => faculties.map((faculty) => faculty.id_faculty),
    [faculties],
  );

  const filteredFacultyIds = useMemo(
    () => (selectedFacultyIds.length === 0 ? allFacultyIds : selectedFacultyIds),
    [allFacultyIds, selectedFacultyIds],
  );

  const degreeOptions = useMemo(
    () => degrees.filter((degree) => filteredFacultyIds.includes(degree.id_faculty)),
    [degrees, filteredFacultyIds],
  );

  const selectedDegreeSet = useMemo(() => new Set(selectedDegreeIds), [selectedDegreeIds]);

  const setFacultyIds = useCallback(
    (next: number[]) => {
      onFacultyIdsChange?.(next);
    },
    [onFacultyIdsChange],
  );

  const setDegreeIds = useCallback(
    (next: number[] | ((prev: number[]) => number[])) => {
      const resolved = typeof next === "function" ? next(selectedDegreeIds) : next;
      onDegreeIdsChange?.(resolved);
    },
    [onDegreeIdsChange, selectedDegreeIds],
  );

  const toggleFaculty = useCallback(
    (facultyId: number, checked: boolean) => {
      const nextFacultyIds =
        selectedFacultyIds.length === 0
          ? allFacultyIds.filter((id) => id !== facultyId)
          : checked
            ? [...selectedFacultyIds, facultyId]
            : selectedFacultyIds.filter((id) => id !== facultyId);

      setFacultyIds(nextFacultyIds);
      setDegreeIds((prev) =>
        prev.filter((degreeId) => {
          const degree = degrees.find((item) => item.id_degree === degreeId);
          if (!degree) return false;
          const validFacultyIds = nextFacultyIds.length === 0 ? allFacultyIds : nextFacultyIds;
          return validFacultyIds.includes(degree.id_faculty);
        }),
      );
    },
    [allFacultyIds, degrees, selectedFacultyIds, setDegreeIds, setFacultyIds],
  );

  const toggleAllFaculties = useCallback(
    (checked: boolean) => {
      if (!checked) return;
      setFacultyIds([]);
      setDegreeIds([]);
    },
    [setDegreeIds, setFacultyIds],
  );

  const toggleDegree = useCallback(
    (degreeId: number, checked: boolean) => {
      const nextDegreeIds =
        selectedDegreeIds.length === 0
          ? degreeOptions.map((degree) => degree.id_degree).filter((id) => id !== degreeId)
          : checked
            ? [...selectedDegreeIds, degreeId]
            : selectedDegreeIds.filter((id) => id !== degreeId);

      setDegreeIds(nextDegreeIds);
    },
    [degreeOptions, selectedDegreeIds, setDegreeIds],
  );

  const toggleAllDegrees = useCallback(
    (checked: boolean) => {
      if (!checked) return;
      setDegreeIds([]);
    },
    [setDegreeIds],
  );

  const facultyCount = useMemo(() => {
    if (selectedFacultyIds.length === 0) return faculties.length;
    return faculties.filter((faculty) => selectedFacultyIds.includes(faculty.id_faculty)).length;
  }, [faculties, selectedFacultyIds]);

  const degreeCount = useMemo(() => {
    if (selectedDegreeIds.length === 0) return degreeOptions.length;
    return degreeOptions.filter((degree) => selectedDegreeIds.includes(degree.id_degree)).length;
  }, [degreeOptions, selectedDegreeIds]);

  return {
    allFacultyIds,
    filteredFacultyIds,
    degreeOptions,
    selectedDegreeSet,
    facultyCount,
    degreeCount,
    toggleFaculty,
    toggleAllFaculties,
    toggleDegree,
    toggleAllDegrees,
    selectedFacultyIds,
    selectedDegreeIds,
  };
}
