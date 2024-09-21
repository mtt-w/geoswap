import "~/styles/main.css"
import { useState, useCallback, useRef } from "react"
import { Alert, AlertTitle, AlertDescription, Button, Input, Label } from "~ui"
import * as geolib from 'geolib';

// const regex = /^[+-]?(180(\.0+)?|1[0-7][0-9](\.\d+)?|[1-9]?[0-9](\.\d+)?)(\s*[\-,| ]\s*)[+-]?(180(\.0+)?|1[0-7][0-9](\.\d+)?|[1-9]?[0-9](\.\d+)?)\s*$/;


function IndexPopup() {
  const [coordinate, setCoordinate] = useState("")
  const [validation, setValidation] = useState<{ message?: string; valid: boolean; }>({
    message: '',
    valid: true
  })

  const validateCoordinates = useCallback((input: string) => {
    if (input?.trim() === "") {
        return {
            message: `The input is empty.`,
            valid: false
        };
    }

    const coordinateRegex = /^[+-]?(180(\.0+)?|1[0-7][0-9](\.\d+)?|[1-9]?[0-9](\.\d+)?)$/;

    const parts = input.split(/\s*[,| ]\s*/);

    if (parts.length < 2) {
        return {
            message: `The coordinates are missing a valid separator: <code>comma (,) pipe (|) spaces ( )</code>`,
            valid: false
        };
    }

    const [firstCoordinate, secondCoordinate] = parts;

    // Validate both coordinates
    if (!coordinateRegex.test(firstCoordinate)) {
        return {
            message: `The first coordinate "${firstCoordinate}" is not a valid coordinate type.`,
            valid: false
        };
    }

    if (!coordinateRegex.test(secondCoordinate)) {
        return {
            message: `The second coordinate "${secondCoordinate}" is not a valid coordinate type.`,
            valid: false
        };
    }

    if (parts.length > 2) {
        return {
            message: `The elevation coordinates will be ignored`,
            valid: true
        };
    }

    return {
        message: `The input "${input}" is valid.`,
        valid: true
    };

  }, []);

  const validateCoordinatesWithValues = useCallback((input :string) => {

    if (input?.trim() === "") {
      return {
          message: null,
          valid: false
      };
    }

    const parts = input.trim().split(/\s*[,| ]\s*/).filter(part => part !== "");

    if (parts.length < 2) {
      if (isNaN(Number(parts[0]))) {
        return {
          message: `"${parts[0]}" is not a valid coordinate.`,
          valid: false
      };
      }
      return {
          message: `Only one coordinate was provided when two were expected.`,
          valid: false
      };
    }

    const firstCoordinate = Number(parts[0]);
    const secondCoordinate = Number(parts[1]);

    console.log(firstCoordinate, secondCoordinate, parts)
    if (isNaN(firstCoordinate) || firstCoordinate > 180 || firstCoordinate < -180) {
      return {
        message: `"${parts[0]}" is not a valid coordinate.`,
        valid: false
      };
    }
    if (isNaN(secondCoordinate)) {
      return {
        message: `"${parts[1]}" is not a valid coordinate or separator (comma, pipe, space).`,
        valid: false
      };
    }
    if (secondCoordinate > 180 || secondCoordinate < -180) {
      return {
        message: `"${parts[1]}" is not a valid coordinate.`,
        valid: false
      };
    }

    if (parts.length > 2) {
      return {
          message: `Altitude coordinate will be ignored and removed.`,
          valid: true
      };
  }

    return {
        message: `The input "${input}" is valid.`,
        valid: true
    };
    
  }, [])


  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setCoordinate(value);
    setValidation(validateCoordinatesWithValues(value));
  };

  return (
    <div className="prose prose-slate p-5 min-w-[500]">
      <div className="grid w-full items-center gap-1.5">
        <Label htmlFor="coordinatesInput" className="flex flex-row justify-between">Coordinates 
          <span className="text-xs text-slate-500">comma, pipe, or space separated</span></Label>
        <Input id="coordinatesInput" onChange={handleChange} value={coordinate} />
        {validation.valid == false && (
          <Alert>
            <AlertTitle dangerouslySetInnerHTML={{ __html: validation.message}} />
            <AlertDescription>
              Latitude ranges between -90° and 90°. Longitude between -180° and 180°
            </AlertDescription>
          </Alert>
        )}
        {/* <Button className='w-full' disabled={!validation.valid}>Submit</Button> */}
      </div>
    </div>
  )
}

export default IndexPopup
