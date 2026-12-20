import { addChild, updateChild } from "@/actions/parent";
import SubmitButton from "@/components/SubmitButton";

type ChildProfile = {
  id: string;
  name: string;
  age: number;
  grade: string;
  school: string;
  notes: string | null;
};

export default function ChildForm({
  child,
}: {
  child?: ChildProfile;
}) {
  return (
    <form
      action={child ? updateChild : addChild}
      className="space-y-5"
    >
      {child && (
        <input
          type="hidden"
          name="childId"
          value={child.id}
        />
      )}

      <div className="grid gap-5 md:grid-cols-2">

        <label>
          Child's full name

          <input
            name="name"
            defaultValue={child?.name}
            maxLength={100}
            minLength={2}
            required
          />
        </label>

        <label>
          Age

          <input
            name="age"
            type="number"
            defaultValue={child?.age}
            min={1}
            max={25}
            required
          />
        </label>

        <label>
          Grade

          <input
            name="grade"
            defaultValue={child?.grade}
            placeholder="Grade 7"
            maxLength={50}
            required
          />
        </label>

        <label>
          School

          <input
            name="school"
            defaultValue={child?.school}
            maxLength={150}
            required
          />
        </label>

      </div>

      <label>
        Additional notes (optional)

        <textarea
          name="notes"
          rows={4}
          defaultValue={child?.notes || ""}
          maxLength={2000}
          placeholder="Learning goals or additional information"
        />
      </label>

      <SubmitButton
        label={child ? "Save changes" : "Add child"}
      />
    </form>
  );
}
