export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      assignment_answers: {
        Row: {
          assignment_id: string;
          awarded_marks: number | null;
          feedback: string;
          question_id: string;
          response: string;
          selected_option: number | null;
          student_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          assignment_id: string;
          awarded_marks?: number | null;
          feedback?: string;
          question_id: string;
          response?: string;
          selected_option?: number | null;
          student_id: string;
          updated_at?: string;
        };
        Update: {
          assignment_id?: string;
          awarded_marks?: number | null;
          feedback?: string;
          question_id?: string;
          response?: string;
          selected_option?: number | null;
          student_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'assignment_answers_assignment_id_student_id_fkey';
            columns: ['assignment_id', 'student_id'];
            isOneToOne: false;
            referencedRelation: 'assignment_results';
            referencedColumns: ['assignment_id', 'student_id'];
          },
          {
            foreignKeyName: 'assignment_answers_question_id_assignment_id_fkey';
            columns: ['question_id', 'assignment_id'];
            isOneToOne: false;
            referencedRelation: 'assignment_questions';
            referencedColumns: ['id', 'assignment_id'];
          },
          {
            foreignKeyName: 'assignment_answers_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'students';
            referencedColumns: ['id'];
          },
        ];
      };
      assignment_files: {
        Row: {
          assignment_id: string;
          byte_size: number;
          created_at: string;
          file_name: string;
          id: string;
          mime_type: string;
          storage_path: string;
          student_id: string | null;
          uploaded_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          assignment_id: string;
          byte_size: number;
          created_at?: string;
          file_name: string;
          id: string;
          mime_type: string;
          storage_path: string;
          student_id?: string | null;
          uploaded_by?: string | null;
        };
        Update: {
          assignment_id?: string;
          byte_size?: number;
          created_at?: string;
          file_name?: string;
          id?: string;
          mime_type?: string;
          storage_path?: string;
          student_id?: string | null;
          uploaded_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'assignment_files_assignment_id_fkey';
            columns: ['assignment_id'];
            isOneToOne: false;
            referencedRelation: 'assignments';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'assignment_files_assignment_id_student_id_fkey';
            columns: ['assignment_id', 'student_id'];
            isOneToOne: false;
            referencedRelation: 'assignment_results';
            referencedColumns: ['assignment_id', 'student_id'];
          },
          {
            foreignKeyName: 'assignment_files_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'students';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'assignment_files_uploaded_by_fkey';
            columns: ['uploaded_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      assignment_questions: {
        Row: {
          assignment_id: string;
          correct_option: number | null;
          created_at: string;
          explanation: string;
          id: string;
          kind: string;
          marks: number;
          options: string[];
          position: number;
          prompt: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          assignment_id: string;
          correct_option?: number | null;
          created_at?: string;
          explanation?: string;
          id?: string;
          kind: string;
          marks?: number;
          options?: string[];
          position?: number;
          prompt: string;
          updated_at?: string;
        };
        Update: {
          assignment_id?: string;
          correct_option?: number | null;
          created_at?: string;
          explanation?: string;
          id?: string;
          kind?: string;
          marks?: number;
          options?: string[];
          position?: number;
          prompt?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'assignment_questions_assignment_id_fkey';
            columns: ['assignment_id'];
            isOneToOne: false;
            referencedRelation: 'assignments';
            referencedColumns: ['id'];
          },
        ];
      };
      assignment_results: {
        Row: {
          assignment_id: string;
          feedback: string;
          mark: number | null;
          marked_at: string | null;
          marked_by: string | null;
          returned_at: string | null;
          status: string;
          student_id: string;
          submitted_at: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          assignment_id: string;
          feedback?: string;
          mark?: number | null;
          marked_at?: string | null;
          marked_by?: string | null;
          returned_at?: string | null;
          status?: string;
          student_id: string;
          submitted_at?: string | null;
          updated_at?: string;
        };
        Update: {
          assignment_id?: string;
          feedback?: string;
          mark?: number | null;
          marked_at?: string | null;
          marked_by?: string | null;
          returned_at?: string | null;
          status?: string;
          student_id?: string;
          submitted_at?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'assignment_results_assignment_id_fkey';
            columns: ['assignment_id'];
            isOneToOne: false;
            referencedRelation: 'assignments';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'assignment_results_marked_by_fkey';
            columns: ['marked_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'assignment_results_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'students';
            referencedColumns: ['id'];
          },
        ];
      };
      assignments: {
        Row: {
          class_id: string;
          created_at: string;
          created_by: string | null;
          due_on: string | null;
          hold_results: boolean;
          id: string;
          instructions: string;
          is_file_handin: boolean;
          max_mark: number | null;
          published_at: string | null;
          status: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          class_id: string;
          created_at?: string;
          created_by?: string | null;
          due_on?: string | null;
          hold_results?: boolean;
          id?: string;
          instructions?: string;
          is_file_handin?: boolean;
          max_mark?: number | null;
          published_at?: string | null;
          status?: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          class_id?: string;
          created_at?: string;
          created_by?: string | null;
          due_on?: string | null;
          hold_results?: boolean;
          id?: string;
          instructions?: string;
          is_file_handin?: boolean;
          max_mark?: number | null;
          published_at?: string | null;
          status?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'assignments_class_id_fkey';
            columns: ['class_id'];
            isOneToOne: false;
            referencedRelation: 'classes';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'assignments_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      audit_log: {
        Row: {
          action: string;
          actor_id: string | null;
          created_at: string;
          details: NonNullable<Json>;
          id: number;
          target_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          created_at?: string;
          details?: NonNullable<Json>;
          id?: never;
          target_id?: string | null;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          created_at?: string;
          details?: NonNullable<Json>;
          id?: never;
          target_id?: string | null;
        };
        Relationships: [];
      };
      class_sessions: {
        Row: {
          class_id: string;
          created_at: string;
          day_of_week: number;
          end_time: string;
          id: string;
          start_time: string;
        };
        ComputedFields: never;
        Insert: {
          class_id: string;
          created_at?: string;
          day_of_week: number;
          end_time: string;
          id?: string;
          start_time: string;
        };
        Update: {
          class_id?: string;
          created_at?: string;
          day_of_week?: number;
          end_time?: string;
          id?: string;
          start_time?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'class_sessions_class_id_fkey';
            columns: ['class_id'];
            isOneToOne: false;
            referencedRelation: 'classes';
            referencedColumns: ['id'];
          },
        ];
      };
      classes: {
        Row: {
          created_at: string;
          delivery: string;
          ends_on: string | null;
          id: string;
          is_active: boolean;
          location: string;
          name: string;
          starts_on: string | null;
          subject: string;
          tutor_id: string | null;
          updated_at: string;
          year_level: number | null;
          year_levels: number[];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          delivery?: string;
          ends_on?: string | null;
          id?: string;
          is_active?: boolean;
          location?: string;
          name: string;
          starts_on?: string | null;
          subject: string;
          tutor_id?: string | null;
          updated_at?: string;
          year_level?: never;
          year_levels?: number[];
        };
        Update: {
          created_at?: string;
          delivery?: string;
          ends_on?: string | null;
          id?: string;
          is_active?: boolean;
          location?: string;
          name?: string;
          starts_on?: string | null;
          subject?: string;
          tutor_id?: string | null;
          updated_at?: string;
          year_level?: never;
          year_levels?: number[];
        };
        Relationships: [
          {
            foreignKeyName: 'classes_tutor_id_fkey';
            columns: ['tutor_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      email_outbox: {
        Row: {
          assignment_id: string;
          attempts: number;
          claimed_at: string | null;
          created_at: string;
          id: string;
          kind: string;
          reason: string | null;
          recipient_id: string;
          recipient_role: string;
          send_before: string | null;
          sent_at: string | null;
          status: string;
          student_id: string;
        };
        ComputedFields: never;
        Insert: {
          assignment_id: string;
          attempts?: number;
          claimed_at?: string | null;
          created_at?: string;
          id?: string;
          kind: string;
          reason?: string | null;
          recipient_id: string;
          recipient_role: string;
          send_before?: string | null;
          sent_at?: string | null;
          status?: string;
          student_id: string;
        };
        Update: {
          assignment_id?: string;
          attempts?: number;
          claimed_at?: string | null;
          created_at?: string;
          id?: string;
          kind?: string;
          reason?: string | null;
          recipient_id?: string;
          recipient_role?: string;
          send_before?: string | null;
          sent_at?: string | null;
          status?: string;
          student_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'email_outbox_assignment_id_fkey';
            columns: ['assignment_id'];
            isOneToOne: false;
            referencedRelation: 'assignments';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'email_outbox_recipient_id_fkey';
            columns: ['recipient_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'email_outbox_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'students';
            referencedColumns: ['id'];
          },
        ];
      };
      enquiries: {
        Row: {
          created_at: string;
          crm_error: string | null;
          crm_lead_id: string | null;
          crm_status: string;
          crm_synced_at: string | null;
          email: string;
          id: string;
          message: string | null;
          name: string;
          phone: string | null;
          wants_updates: boolean;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          crm_error?: string | null;
          crm_lead_id?: string | null;
          crm_status?: string;
          crm_synced_at?: string | null;
          email: string;
          id?: string;
          message?: string | null;
          name: string;
          phone?: string | null;
          wants_updates?: boolean;
        };
        Update: {
          created_at?: string;
          crm_error?: string | null;
          crm_lead_id?: string | null;
          crm_status?: string;
          crm_synced_at?: string | null;
          email?: string;
          id?: string;
          message?: string | null;
          name?: string;
          phone?: string | null;
          wants_updates?: boolean;
        };
        Relationships: [];
      };
      enquiry_rate_limits: {
        Row: {
          created_at: string;
          ip_hash: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          ip_hash: string;
        };
        Update: {
          created_at?: string;
          ip_hash?: string;
        };
        Relationships: [];
      };
      enrolments: {
        Row: {
          class_id: string;
          enrolled_at: string;
          student_id: string;
        };
        ComputedFields: never;
        Insert: {
          class_id: string;
          enrolled_at?: string;
          student_id: string;
        };
        Update: {
          class_id?: string;
          enrolled_at?: string;
          student_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'enrolments_class_id_fkey';
            columns: ['class_id'];
            isOneToOne: false;
            referencedRelation: 'classes';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'enrolments_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'students';
            referencedColumns: ['id'];
          },
        ];
      };
      families: {
        Row: {
          code: string;
          created_at: string;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          code?: string;
          created_at?: string;
          id?: string;
        };
        Update: {
          code?: string;
          created_at?: string;
          id?: string;
        };
        Relationships: [];
      };
      family_payments: {
        Row: {
          amount_cents: number;
          created_at: string;
          created_by: string | null;
          family_id: string | null;
          id: string;
          invoice_ref: string;
          note: string;
          paid_on: string;
          payer_name: string;
          reference: string;
        };
        ComputedFields: never;
        Insert: {
          amount_cents: number;
          created_at?: string;
          created_by?: string | null;
          family_id?: string | null;
          id?: string;
          invoice_ref?: string;
          note?: string;
          paid_on: string;
          payer_name: string;
          reference?: string;
        };
        Update: {
          amount_cents?: number;
          created_at?: string;
          created_by?: string | null;
          family_id?: string | null;
          id?: string;
          invoice_ref?: string;
          note?: string;
          paid_on?: string;
          payer_name?: string;
          reference?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'family_payments_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'family_payments_family_id_fkey';
            columns: ['family_id'];
            isOneToOne: false;
            referencedRelation: 'families';
            referencedColumns: ['id'];
          },
        ];
      };
      mock_exams: {
        Row: {
          any_year: boolean;
          closes_at: string | null;
          created_at: string;
          created_by: string | null;
          id: string;
          instructions: string;
          needs_code: boolean;
          open_ended: boolean;
          opens_at: string | null;
          published_at: string | null;
          released_at: string | null;
          released_by: string | null;
          results_at: string | null;
          show_component_scores: boolean;
          status: string;
          stream: string | null;
          subject: string | null;
          title: string;
          updated_at: string;
          year_levels: number[];
        };
        ComputedFields: never;
        Insert: {
          any_year?: boolean;
          closes_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          instructions?: string;
          needs_code?: boolean;
          open_ended?: boolean;
          opens_at?: string | null;
          published_at?: string | null;
          released_at?: string | null;
          released_by?: string | null;
          results_at?: string | null;
          show_component_scores?: boolean;
          status?: string;
          stream?: string | null;
          subject?: string | null;
          title: string;
          updated_at?: string;
          year_levels?: number[];
        };
        Update: {
          any_year?: boolean;
          closes_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          instructions?: string;
          needs_code?: boolean;
          open_ended?: boolean;
          opens_at?: string | null;
          published_at?: string | null;
          released_at?: string | null;
          released_by?: string | null;
          results_at?: string | null;
          show_component_scores?: boolean;
          status?: string;
          stream?: string | null;
          subject?: string | null;
          title?: string;
          updated_at?: string;
          year_levels?: number[];
        };
        Relationships: [
          {
            foreignKeyName: 'mock_exams_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'mock_exams_released_by_fkey';
            columns: ['released_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      mock_test_answers: {
        Row: {
          answer_text: string | null;
          attempt_id: string;
          awarded_marks: number | null;
          marked_at: string | null;
          marked_by: string | null;
          marker_comment: string;
          question_id: string;
          selected_option: number | null;
        };
        ComputedFields: never;
        Insert: {
          answer_text?: string | null;
          attempt_id: string;
          awarded_marks?: number | null;
          marked_at?: string | null;
          marked_by?: string | null;
          marker_comment?: string;
          question_id: string;
          selected_option?: number | null;
        };
        Update: {
          answer_text?: string | null;
          attempt_id?: string;
          awarded_marks?: number | null;
          marked_at?: string | null;
          marked_by?: string | null;
          marker_comment?: string;
          question_id?: string;
          selected_option?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'mock_test_answers_attempt_id_fkey';
            columns: ['attempt_id'];
            isOneToOne: false;
            referencedRelation: 'mock_test_attempts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'mock_test_answers_marked_by_fkey';
            columns: ['marked_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'mock_test_answers_question_id_fkey';
            columns: ['question_id'];
            isOneToOne: false;
            referencedRelation: 'mock_test_questions';
            referencedColumns: ['id'];
          },
        ];
      };
      mock_test_attempts: {
        Row: {
          id: string;
          profile_id: string;
          score: number | null;
          started_at: string;
          submitted_at: string | null;
          test_id: string;
          total: number | null;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          profile_id: string;
          score?: number | null;
          started_at?: string;
          submitted_at?: string | null;
          test_id: string;
          total?: number | null;
        };
        Update: {
          id?: string;
          profile_id?: string;
          score?: number | null;
          started_at?: string;
          submitted_at?: string | null;
          test_id?: string;
          total?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'mock_test_attempts_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'mock_test_attempts_test_id_fkey';
            columns: ['test_id'];
            isOneToOne: false;
            referencedRelation: 'mock_tests';
            referencedColumns: ['id'];
          },
        ];
      };
      mock_test_passages: {
        Row: {
          body: string;
          byline: string;
          created_at: string;
          id: string;
          kind: string;
          source: string;
          test_id: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          byline?: string;
          created_at?: string;
          id?: string;
          kind?: string;
          source?: string;
          test_id: string;
          title: string;
        };
        Update: {
          body?: string;
          byline?: string;
          created_at?: string;
          id?: string;
          kind?: string;
          source?: string;
          test_id?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'mock_test_passages_test_id_fkey';
            columns: ['test_id'];
            isOneToOne: false;
            referencedRelation: 'mock_tests';
            referencedColumns: ['id'];
          },
        ];
      };
      mock_test_questions: {
        Row: {
          correct_option: number | null;
          created_at: string;
          explanation: string;
          figure_path: string | null;
          id: string;
          kind: string;
          marking_notes: string;
          marks: number;
          options: string[] | null;
          passage_id: string | null;
          position: number;
          prompt: string;
          test_id: string;
          updated_at: string;
          word_limit: number | null;
        };
        ComputedFields: never;
        Insert: {
          correct_option?: number | null;
          created_at?: string;
          explanation?: string;
          figure_path?: string | null;
          id?: string;
          kind?: string;
          marking_notes?: string;
          marks?: number;
          options?: string[] | null;
          passage_id?: string | null;
          position?: number;
          prompt: string;
          test_id: string;
          updated_at?: string;
          word_limit?: number | null;
        };
        Update: {
          correct_option?: number | null;
          created_at?: string;
          explanation?: string;
          figure_path?: string | null;
          id?: string;
          kind?: string;
          marking_notes?: string;
          marks?: number;
          options?: string[] | null;
          passage_id?: string | null;
          position?: number;
          prompt?: string;
          test_id?: string;
          updated_at?: string;
          word_limit?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'mock_test_questions_passage';
            columns: ['passage_id', 'test_id'];
            isOneToOne: false;
            referencedRelation: 'mock_test_passages';
            referencedColumns: ['id', 'test_id'];
          },
          {
            foreignKeyName: 'mock_test_questions_test_id_fkey';
            columns: ['test_id'];
            isOneToOne: false;
            referencedRelation: 'mock_tests';
            referencedColumns: ['id'];
          },
        ];
      };
      mock_tests: {
        Row: {
          any_year: boolean;
          closes_at: string | null;
          created_at: string;
          created_by: string | null;
          exam_id: string | null;
          id: string;
          instructions: string;
          needs_code: boolean;
          pass_mark: number | null;
          position: number | null;
          released_at: string | null;
          released_by: string | null;
          status: string;
          stream: string | null;
          subject: string | null;
          time_limit_minutes: number | null;
          title: string;
          updated_at: string;
          weight: number | null;
          year_levels: number[];
        };
        ComputedFields: never;
        Insert: {
          any_year?: boolean;
          closes_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          exam_id?: string | null;
          id?: string;
          instructions?: string;
          needs_code?: boolean;
          pass_mark?: number | null;
          position?: number | null;
          released_at?: string | null;
          released_by?: string | null;
          status?: string;
          stream?: string | null;
          subject?: string | null;
          time_limit_minutes?: number | null;
          title: string;
          updated_at?: string;
          weight?: number | null;
          year_levels?: number[];
        };
        Update: {
          any_year?: boolean;
          closes_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          exam_id?: string | null;
          id?: string;
          instructions?: string;
          needs_code?: boolean;
          pass_mark?: number | null;
          position?: number | null;
          released_at?: string | null;
          released_by?: string | null;
          status?: string;
          stream?: string | null;
          subject?: string | null;
          time_limit_minutes?: number | null;
          title?: string;
          updated_at?: string;
          weight?: number | null;
          year_levels?: number[];
        };
        Relationships: [
          {
            foreignKeyName: 'mock_tests_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'mock_tests_exam_id_fkey';
            columns: ['exam_id'];
            isOneToOne: false;
            referencedRelation: 'mock_exams';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'mock_tests_released_by_fkey';
            columns: ['released_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      notification_settings: {
        Row: {
          due_tomorrow: boolean;
          new_assignment: boolean;
          profile_id: string;
          updated_at: string;
          work_returned: boolean;
        };
        ComputedFields: never;
        Insert: {
          due_tomorrow?: boolean;
          new_assignment?: boolean;
          profile_id: string;
          updated_at?: string;
          work_returned?: boolean;
        };
        Update: {
          due_tomorrow?: boolean;
          new_assignment?: boolean;
          profile_id?: string;
          updated_at?: string;
          work_returned?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'notification_settings_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      posts: {
        Row: {
          author_id: string | null;
          body: string;
          created_at: string;
          id: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string | null;
          body: string;
          created_at?: string;
          id?: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          author_id?: string | null;
          body?: string;
          created_at?: string;
          id?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar_path: string | null;
          bio: string;
          care_terms_due_at: string | null;
          conduct_accepted_at: string | null;
          created_at: string;
          email: string;
          family_id: string | null;
          full_name: string;
          health_terms_accepted_at: string | null;
          id: string;
          invited_at: string | null;
          is_active: boolean;
          joined_at: string | null;
          last_sign_in_at: string | null;
          leave_alone_consent_at: string | null;
          marketing_consent_at: string | null;
          password_set_at: string | null;
          phone: string | null;
          pickup_terms_accepted_at: string | null;
          policy_update_due_at: string | null;
          qualifications: string[];
          recording_consent_at: string | null;
          results_publicity_consent_at: string | null;
          role: Database['public']['Enums']['app_role'];
          status: Database['public']['Enums']['account_status'];
          subjects: string[];
          terms_accepted_at: string | null;
          updated_at: string;
          video_publicity_consent_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          avatar_path?: string | null;
          bio?: string;
          care_terms_due_at?: string | null;
          conduct_accepted_at?: string | null;
          created_at?: string;
          email: string;
          family_id?: string | null;
          full_name?: string;
          health_terms_accepted_at?: string | null;
          id: string;
          invited_at?: string | null;
          is_active?: boolean;
          joined_at?: string | null;
          last_sign_in_at?: string | null;
          leave_alone_consent_at?: string | null;
          marketing_consent_at?: string | null;
          password_set_at?: string | null;
          phone?: string | null;
          pickup_terms_accepted_at?: string | null;
          policy_update_due_at?: string | null;
          qualifications?: string[];
          recording_consent_at?: string | null;
          results_publicity_consent_at?: string | null;
          role?: Database['public']['Enums']['app_role'];
          status?: Database['public']['Enums']['account_status'];
          subjects?: string[];
          terms_accepted_at?: string | null;
          updated_at?: string;
          video_publicity_consent_at?: string | null;
        };
        Update: {
          avatar_path?: string | null;
          bio?: string;
          care_terms_due_at?: string | null;
          conduct_accepted_at?: string | null;
          created_at?: string;
          email?: string;
          family_id?: string | null;
          full_name?: string;
          health_terms_accepted_at?: string | null;
          id?: string;
          invited_at?: string | null;
          is_active?: boolean;
          joined_at?: string | null;
          last_sign_in_at?: string | null;
          leave_alone_consent_at?: string | null;
          marketing_consent_at?: string | null;
          password_set_at?: string | null;
          phone?: string | null;
          pickup_terms_accepted_at?: string | null;
          policy_update_due_at?: string | null;
          qualifications?: string[];
          recording_consent_at?: string | null;
          results_publicity_consent_at?: string | null;
          role?: Database['public']['Enums']['app_role'];
          status?: Database['public']['Enums']['account_status'];
          subjects?: string[];
          terms_accepted_at?: string | null;
          updated_at?: string;
          video_publicity_consent_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'profiles_family_id_fkey';
            columns: ['family_id'];
            isOneToOne: false;
            referencedRelation: 'families';
            referencedColumns: ['id'];
          },
        ];
      };
      student_guardians: {
        Row: {
          created_at: string;
          parent_id: string;
          student_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          parent_id: string;
          student_id: string;
        };
        Update: {
          created_at?: string;
          parent_id?: string;
          student_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'student_guardians_parent_id_fkey';
            columns: ['parent_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'student_guardians_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'students';
            referencedColumns: ['id'];
          },
        ];
      };
      students: {
        Row: {
          consent_recorded_at: string | null;
          consent_recorded_by: string | null;
          consent_source: string | null;
          created_at: string;
          family_id: string;
          full_name: string;
          id: string;
          is_active: boolean;
          profile_id: string | null;
          updated_at: string;
          year_level: number | null;
        };
        ComputedFields: never;
        Insert: {
          consent_recorded_at?: string | null;
          consent_recorded_by?: string | null;
          consent_source?: string | null;
          created_at?: string;
          family_id?: string;
          full_name: string;
          id?: string;
          is_active?: boolean;
          profile_id?: string | null;
          updated_at?: string;
          year_level?: number | null;
        };
        Update: {
          consent_recorded_at?: string | null;
          consent_recorded_by?: string | null;
          consent_source?: string | null;
          created_at?: string;
          family_id?: string;
          full_name?: string;
          id?: string;
          is_active?: boolean;
          profile_id?: string | null;
          updated_at?: string;
          year_level?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'students_consent_recorded_by_fkey';
            columns: ['consent_recorded_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'students_family_id_fkey';
            columns: ['family_id'];
            isOneToOne: false;
            referencedRelation: 'families';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'students_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      accept_care_terms: {
        Args: { accepts_health_terms: boolean; accepts_pickup_terms: boolean };
        Returns: undefined;
      };
      accept_policy_update: { Args: Record<PropertyKey, never>; Returns: undefined };
      admin_assign_payment: { Args: { family_code: string; payment: string }; Returns: undefined };
      admin_delete_payment: { Args: { payment: string }; Returns: undefined };
      admin_email_problems: {
        Args: { max_rows?: number };
        Returns: {
          assignment_title: string;
          created_at: string;
          id: string;
          kind: string;
          reason: string;
          recipient_role: string;
          state: string;
        }[];
      };
      admin_list_activity: {
        Args: { max_rows?: number };
        Returns: {
          action: string;
          actor_name: string;
          created_at: string;
          details: Json;
          id: number;
          target_name: string;
        }[];
      };
      admin_list_deletion_requests: {
        Args: Record<PropertyKey, never>;
        Returns: {
          email: string;
          full_name: string;
          profile_id: string;
          requested_at: string;
          role: Database['public']['Enums']['app_role'];
        }[];
      };
      admin_list_families: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_list_staff: {
        Args: { target?: string };
        Returns: {
          avatar_path: string;
          bio: string;
          email: string;
          full_name: string;
          has_two_step: boolean;
          id: string;
          invited_at: string;
          is_active: boolean;
          joined_at: string;
          last_sign_in_at: string;
          phone: string;
          qualifications: string[];
          role: Database['public']['Enums']['app_role'];
          subjects: string[];
          terms_accepted_at: string;
        }[];
      };
      admin_list_users: {
        Args: Record<PropertyKey, never>;
        Returns: {
          email: string;
          finished: boolean;
          full_name: string;
          id: string;
          is_active: boolean;
          results_publicity_consent_at: string;
          role: string;
          signed_up_at: string;
          signed_up_with: string;
          terms_accepted_at: string;
          video_publicity_consent_at: string;
        }[];
      };
      admin_log: {
        Args: { action: string; actor: string; details?: Json; target: string };
        Returns: undefined;
      };
      admin_promote_user: { Args: { target: string; target_student: string }; Returns: undefined };
      admin_record_consent: { Args: { target_student: string }; Returns: undefined };
      admin_record_payment: {
        Args: {
          amount_cents: number;
          invoice_ref: string;
          note: string;
          paid: string;
          payer: string;
          reference: string;
        };
        Returns: Json;
      };
      admin_set_active: { Args: { active: boolean; target: string }; Returns: undefined };
      admin_set_role: {
        Args: { new_role: Database['public']['Enums']['app_role']; target: string };
        Returns: undefined;
      };
      admin_set_sign_up_open: { Args: { is_open: boolean }; Returns: undefined };
      admin_unlink_parent: {
        Args: { target_parent: string; target_student: string };
        Returns: undefined;
      };
      am_i_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      app_minimum_build: { Args: { platform: string }; Returns: number };
      assignment_storage_objects: { Args: { target_assignment: string }; Returns: string[] };
      complete_onboarding: {
        Args: {
          accepts_conduct?: boolean;
          accepts_health_terms?: boolean;
          accepts_pickup_terms?: boolean;
          accepts_terms?: boolean;
          allows_leaving_alone?: boolean;
          allows_recording?: boolean;
          allows_results_publicity?: boolean;
          allows_video_publicity?: boolean;
          new_full_name: string;
          new_phone?: string;
          new_year_level?: string;
          wants_marketing?: boolean;
        };
        Returns: undefined;
      };
      complete_sign_up: {
        Args: { accepts_terms?: boolean; allows_media?: boolean; new_full_name: string };
        Returns: undefined;
      };
      hook_before_user_created: { Args: { event: Json }; Returns: Json };
      invite_token_claim: { Args: { client_ip_hash: string; hash: string }; Returns: string };
      invite_token_release: { Args: { hash: string }; Returns: undefined };
      invite_token_store: { Args: { hash: string; target: string }; Returns: string };
      left_behind_assignment_objects: { Args: Record<PropertyKey, never>; Returns: string[] };
      mock_cancel_code: { Args: { target: string }; Returns: undefined };
      mock_close_now: { Args: { target: string }; Returns: undefined };
      mock_component_open: { Args: { target: string }; Returns: Json };
      mock_component_passages: { Args: { target: string }; Returns: Json };
      mock_component_save_answer: {
        Args: { chosen_option: number; target_question: string; target_test: string };
        Returns: undefined;
      };
      mock_component_save_text: {
        Args: { response: string; target_question: string; target_test: string };
        Returns: undefined;
      };
      mock_component_start: { Args: { target: string }; Returns: undefined };
      mock_component_submit: { Args: { target: string }; Returns: undefined };
      mock_exam_add_component: {
        Args: {
          instructions: string;
          minutes: number;
          name: string;
          pass?: number;
          target: string;
          weighting: number;
        };
        Returns: string;
      };
      mock_exam_admin_answers: { Args: { taker: string; target: string }; Returns: Json };
      mock_exam_admin_results: { Args: { target: string }; Returns: Json };
      mock_exam_codes: {
        Args: { target: string };
        Returns: {
          cancelled_at: string;
          code: string;
          created_at: string;
          id: string;
          used_at: string;
          used_by_name: string;
        }[];
      };
      mock_exam_leaderboard: { Args: { target: string; target_student?: string }; Returns: Json };
      mock_exam_make_codes: { Args: { how_many: number; target: string }; Returns: number };
      mock_exam_move_component: { Args: { step: number; target: string }; Returns: undefined };
      mock_exam_open: { Args: { target: string }; Returns: Json };
      mock_exam_public_notice: {
        Args: Record<PropertyKey, never>;
        Returns: {
          closes_at: string;
          opens_at: string;
          stream: string;
          title: string;
        }[];
      };
      mock_exam_release: { Args: { target: string }; Returns: undefined };
      mock_exam_result: { Args: { target: string }; Returns: Json };
      mock_exam_split_weights: { Args: { target: string }; Returns: undefined };
      mock_exam_withdraw: { Args: { target: string }; Returns: undefined };
      mock_exams_admin_list: {
        Args: Record<PropertyKey, never>;
        Returns: {
          closes_at: string;
          component_count: number;
          id: string;
          opens_at: string;
          question_count: number;
          results_at: string;
          status: string;
          taker_count: number;
          title: string;
          updated_at: string;
        }[];
      };
      mock_exams_for_me: {
        Args: Record<PropertyKey, never>;
        Returns: {
          any_year: boolean;
          closes_at: string;
          component_count: number;
          done_count: number;
          id: string;
          needs_code: boolean;
          opens_at: string;
          results_at: string;
          results_ready: boolean;
          running: boolean;
          stream: string;
          subject: string;
          title: string;
          unlocked: boolean;
          year_levels: number[];
        }[];
      };
      mock_make_codes: { Args: { how_many: number; target: string }; Returns: number };
      mock_marking_answers: { Args: { target: string }; Returns: Json };
      mock_marking_queue: { Args: Record<PropertyKey, never>; Returns: Json };
      mock_move_question: { Args: { step: number; target: string }; Returns: undefined };
      mock_redeem_code: { Args: { code: string; target: string }; Returns: Json };
      mock_redeem_exam_code: { Args: { code: string; target: string }; Returns: Json };
      mock_release: { Args: { closes?: string; target: string }; Returns: undefined };
      mock_save_answer: {
        Args: { chosen_option: number; target_question: string; target_test: string };
        Returns: undefined;
      };
      mock_save_mark: {
        Args: {
          awarded: number;
          feedback?: string;
          seen?: string;
          target_attempt: string;
          target_question: string;
        };
        Returns: string;
      };
      mock_set_closing: { Args: { closes: string; target: string }; Returns: undefined };
      mock_start: { Args: { target: string }; Returns: undefined };
      mock_submit: { Args: { target: string }; Returns: Json };
      mock_test_codes: {
        Args: { target: string };
        Returns: {
          cancelled_at: string;
          code: string;
          created_at: string;
          id: string;
          used_at: string;
          used_by_name: string;
        }[];
      };
      mock_test_cover: { Args: { target: string }; Returns: Json };
      mock_test_open: { Args: { target: string }; Returns: Json };
      mock_test_passages: { Args: { target: string }; Returns: Json };
      mock_test_results: {
        Args: { target: string };
        Returns: {
          attempt_id: string;
          code: string;
          passed: boolean;
          percentage: number;
          score: number;
          submitted_at: string;
          taker_name: string;
          total: number;
          total_rows: number;
        }[];
      };
      mock_test_text_count: { Args: { target: string }; Returns: number };
      mock_tests_admin_list: {
        Args: Record<PropertyKey, never>;
        Returns: {
          any_year: boolean;
          closes_at: string;
          created_at: string;
          created_by_name: string;
          id: string;
          question_count: number;
          released_at: string;
          status: string;
          stream: string;
          subject: string;
          submitted_count: number;
          title: string;
          updated_at: string;
          year_levels: number[];
        }[];
      };
      mock_tests_for_me: {
        Args: Record<PropertyKey, never>;
        Returns: {
          any_year: boolean;
          closes_at: string;
          id: string;
          needs_code: boolean;
          passed: boolean;
          percentage: number;
          question_count: number;
          released_at: string;
          score: number;
          status: string;
          stream: string;
          subject: string;
          submitted_at: string;
          title: string;
          total: number;
          unlocked: boolean;
          year_levels: number[];
        }[];
      };
      mock_withdraw: { Args: { target: string }; Returns: undefined };
      move_question: { Args: { step: number; target: string }; Returns: undefined };
      my_has_password: { Args: Record<PropertyKey, never>; Returns: boolean };
      my_onboarding: {
        Args: Record<PropertyKey, never>;
        Returns: {
          email: string;
          full_name: string;
          role: Database['public']['Enums']['app_role'];
          year_level: number;
        }[];
      };
      my_payment_codes: {
        Args: Record<PropertyKey, never>;
        Returns: {
          code: string;
          holder: string;
          is_own: boolean;
        }[];
      };
      my_sign_up: {
        Args: Record<PropertyKey, never>;
        Returns: {
          can_finish: boolean;
          email: string;
          full_name: string;
          signed_up_with: string;
        }[];
      };
      notify_claim_emails: {
        Args: { supported_kinds?: string[] };
        Returns: {
          assignment_id: string;
          assignment_title: string;
          child_first_name: string;
          class_name: string;
          due_on: string;
          email: string;
          id: string;
          kind: string;
          recipient_first_name: string;
          recipient_role: string;
          student_id: string;
        }[];
      };
      notify_flag_config_missing: { Args: Record<PropertyKey, never>; Returns: undefined };
      notify_record_result: {
        Args: { failure_reason?: string; outcome: string; target: string };
        Returns: undefined;
      };
      parent_child_assignment: {
        Args: { target_assignment: string; target_student: string };
        Returns: Json;
      };
      parent_child_assignments: {
        Args: { target_student: string };
        Returns: {
          answered_count: number;
          assignment_id: string;
          class_name: string;
          comment: string;
          due_on: string;
          is_file_handin: boolean;
          is_late: boolean;
          is_past_class: boolean;
          mark: number;
          published_at: string;
          question_count: number;
          returned_at: string;
          status: string;
          subject: string;
          submitted_at: string;
          title: string;
          total_marks: number;
        }[];
      };
      parent_child_timetable: {
        Args: { target_student: string };
        Returns: {
          class_id: string;
          class_name: string;
          day_of_week: number;
          delivery: string;
          end_time: string;
          ends_on: string;
          location: string;
          session_id: string;
          start_time: string;
          starts_on: string;
          subject: string;
          tutor_name: string;
        }[];
      };
      parent_children: {
        Args: Record<PropertyKey, never>;
        Returns: {
          account_status: string;
          class_names: string[];
          consent_recorded_at: string;
          full_name: string;
          student_id: string;
          year_level: number;
        }[];
      };
      parent_give_consent: { Args: { target_student: string }; Returns: undefined };
      parent_mock_result: { Args: { target_exam: string; target_student: string }; Returns: Json };
      parent_mock_results: {
        Args: { target_student: string };
        Returns: {
          id: string;
          ready: boolean;
          results_at: string;
          title: string;
        }[];
      };
      request_account_deletion: { Args: Record<PropertyKey, never>; Returns: string };
      set_my_consents: {
        Args: {
          allows_leaving_alone?: boolean;
          allows_recording?: boolean;
          allows_results_publicity: boolean;
          allows_video_publicity: boolean;
          wants_marketing: boolean;
        };
        Returns: undefined;
      };
      sign_up_email_open: { Args: Record<PropertyKey, never>; Returns: boolean };
      sign_up_guard_ready: { Args: Record<PropertyKey, never>; Returns: boolean };
      sign_up_status: { Args: Record<PropertyKey, never>; Returns: string };
      staff_register_attachment: {
        Args: { display_name: string; object_path: string; target_assignment: string };
        Returns: string;
      };
      staff_remove_attachment: { Args: { target_file: string }; Returns: string };
      student_assignment: { Args: { target: string }; Returns: Json };
      student_assignments: {
        Args: Record<PropertyKey, never>;
        Returns: {
          answered_count: number;
          assignment_id: string;
          class_name: string;
          comment: string;
          due_on: string;
          is_file_handin: boolean;
          is_late: boolean;
          is_past_class: boolean;
          mark: number;
          published_at: string;
          question_count: number;
          returned_at: string;
          status: string;
          subject: string;
          submitted_at: string;
          title: string;
          total_marks: number;
        }[];
      };
      student_register_file: {
        Args: { display_name: string; object_path: string; target_assignment: string };
        Returns: string;
      };
      student_remove_file: { Args: { target_file: string }; Returns: string };
      student_save_answer: {
        Args: {
          answer_text?: string;
          chosen_option?: number;
          target_assignment: string;
          target_question: string;
        };
        Returns: undefined;
      };
      student_submit: { Args: { target_assignment: string }; Returns: string };
      student_timetable: {
        Args: Record<PropertyKey, never>;
        Returns: {
          class_id: string;
          class_name: string;
          day_of_week: number;
          delivery: string;
          end_time: string;
          ends_on: string;
          location: string;
          session_id: string;
          start_time: string;
          starts_on: string;
          subject: string;
          tutor_name: string;
        }[];
      };
    };
    Enums: {
      account_status: 'invited' | 'active';
      app_role: 'tutor' | 'admin' | 'student' | 'parent' | 'user';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      account_status: ['invited', 'active'],
      app_role: ['tutor', 'admin', 'student', 'parent', 'user'],
    },
  },
} as const;
