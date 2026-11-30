
import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { LanguageService } from '../../../core/services/language.service';
import { environment } from '../../../../environments/environment';
import { Time12Pipe } from '../../../shared/pipes/time-12.pipe';
interface TrackBooking {
  id: number;
  trackId: number;
  trackTitle: string;
  enrolledAt: string;
  status: string | number;
  completedAt: string | null;
  approvedPrice: number;
  bookingType: string | number;
  approvalStatus: string | number;
}

interface WorkshopBooking {
  id: number;
  workshopId: number;
  workshopTitle: string;
  trackTitle: string;
  bookedAt: string;
  status: string | number;
  source: string | number;
  approvalStatus: string | number;
  date: string;
  startTime: string;
  endTime: string;
  place: string;
}

interface InteractiveBooking {
  id: number;
  interactiveActivityId: number;
  activityTitle: string;
  trackTitle: string;
  bookedAt: string;
  status: string | number;
  source: string | number;
  approvalStatus: string | number;
  date: string;
  startTime: string;
  endTime: string;
}

interface Student {
  id: string;
  userName: string;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  emailConfirmed: boolean;
  phoneNumberConfirmed: boolean;
  profileImageUrl: string | null;
  bio: string | null;
  isActive: boolean;
  createdAt: string;
  accountType: string | number;
  trackBookings: TrackBooking[];
  workshopBookings: WorkshopBooking[];
  interactiveBookings: InteractiveBooking[];
  totalTrackBookings: number;
  totalWorkshopBookings: number;
  totalInteractiveBookings: number;
}

interface StudentsResponse {
  totalCount: number;
  students: Student[];
}

@Component({
  selector: 'app-admin-students',
  standalone: true,
  imports: [CommonModule, Time12Pipe],
  templateUrl: './admin-students.html'
})
export class AdminStudents implements OnInit {
  private readonly apiUrl = `${environment.apiUrl}/api/Admin/students`;
   private cdr = inject(ChangeDetectorRef);
  students: Student[] = [];
  isLoading = true;
  errorMessage = '';
  searchTerm = '';
  expandedStudentId: string | null = null;

  constructor(private http: HttpClient,
     public languageService: LanguageService,) {}

  ngOnInit(): void {
    this.loadStudents();
  }

  loadStudents(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.http.get<StudentsResponse>(this.apiUrl, {
      withCredentials: true
    }).subscribe({
      next: response => {
        this.students = (response.students ?? []).map(student => {
          const trackBookings = student.trackBookings ?? [];
          const workshopBookings = student.workshopBookings ?? [];
          const interactiveBookings = Array.from(
          new Map(
            (student.interactiveBookings ?? []).map(booking => {
              const key = [
                booking.activityTitle?.trim().toLowerCase(),
                booking.trackTitle?.trim().toLowerCase()
              ].join('|');

              return [key, booking];
            })
          ).values()
        );

          return {
            ...student,
            trackBookings,
            workshopBookings,
            interactiveBookings,

            totalTrackBookings: student.totalTrackBookings ?? 0,
            totalWorkshopBookings: student.totalWorkshopBookings ?? 0,

            // Count unique interactive activities, not recurring occurrences.
            totalInteractiveBookings: interactiveBookings.length
          };
        });

        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: error => {
        console.error('Could not load students:', error);
        this.errorMessage =
          error.error?.message || 'Could not load students.';
        this.isLoading = false;
      }
    });
  }

  get filteredStudents(): Student[] {
    const term = this.searchTerm.trim().toLowerCase();

    if (!term) {
      return this.students;
    }

    return this.students.filter(student =>
      (student.fullName ?? '').toLowerCase().includes(term) ||
      (student.userName ?? '').toLowerCase().includes(term) ||
      (student.email ?? '').toLowerCase().includes(term)
    );
  }
  getStudentAccountType(type: string | number): string {
  const value = String(type).toLowerCase();

  if (value === '0' || value === 'group') {
    return 'group';
  }

  if (value === '1' || value === 'private') {
    return 'private';
  }

  return 'unknown';
}




getEnumText(value: string | number, type: 'bookingType' | 'approvalStatus' | 'sessionStatus' | 'bookingSource'): string {
  const text = String(value).toLowerCase();

  const mappings: Record<string, Record<string, string>> = {
    bookingType: {
      '0': 'Track Only',
      '1': 'Track with Interactive',
      '2': 'Track with Interactive and Workshop',
      '3': 'Track with Interactive, Workshop and Coaching',
      'trackonly': 'Track Only',
      'trackwithinteractive': 'Track with Interactive',
      'trackwithinteractiveandworkshop': 'Track with Interactive and Workshop',
      'trackwithcoaching': 'Track with Coaching'
    },

    approvalStatus: {
      '0': 'Pending',
      '1': 'Approved',
      '2': 'Rejected',
      'pending': 'Pending',
      'approved': 'Approved',
      'rejected': 'Rejected'
    },

    sessionStatus: {
      '0': 'Scheduled',
      '1': 'Ongoing',
      '2': 'Finished',
      '3': 'Cancelled',
      '4': 'Active',
      '5': 'Completed',
      '6': 'Missed',
      'scheduled': 'Scheduled',
      'ongoing': 'Ongoing',
      'finished': 'Finished',
      'cancelled': 'Cancelled',
      'active': 'Active',
      'completed': 'Completed',
      'missed': 'Missed'
    },

    bookingSource: {
      '0': 'Individual',
      '1': 'Track Booking',
      'individual': 'Individual',
      'trackbooking': 'Track Booking'
    }
  };

  return mappings[type][text] ?? String(value);
}




  toggleDetails(studentId: string): void {
    this.expandedStudentId =
      this.expandedStudentId === studentId ? null : studentId;
  }

  getBookingCount(student: Student): number {
    return student.totalTrackBookings +
      student.totalWorkshopBookings +
      student.totalInteractiveBookings;
  }

  getBookingStatusClass(status: string | number): string {
    const value = String(status).toLowerCase();

    if (value === 'approved' || value === 'confirmed' || value === 'completed') {
      return 'bg-emerald-100 text-emerald-700';
    }

    if (value === 'pending' || value === '0') {
      return 'bg-amber-100 text-amber-700';
    }

    if (value === 'rejected' || value === 'cancelled' || value === 'canceled') {
      return 'bg-red-100 text-red-700';
    }

    return 'bg-slate-100 text-slate-700';
  }
}
